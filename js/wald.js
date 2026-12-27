// Die Welt von REQUIEN in einem Stück: im Süden die Siedlung der Jäger in den Kronen, davor der Ausguck, im Westen und Osten je
// eine Lichtung mit einem kleineren Requiem, in der Mitte die große Lichtung. Namen stehen in namen.js, der Ablauf in kampf.js.
// M ist der Maßstab der Welt: Stämme, Abstände, Masken. Türen, Geländer, Kerzen bleiben in Menschengröße, daran sieht man, wie
// riesig der Rest ist.
// Jeder Stamm ist ein fester Zylinder, die Seile (zweiseil.js) greifen überall; dafür gibt es hier keine Ankerpunkte.
// Der Wald gehört einem Orden: Er schneidet die Stämme auf, legt seine Toten hinein und näht sie zu. Davor stehen Kerzen, darüber wachen
// Heiligenmasken. Wo ein Requiem haust, liegen die Reste derer, die es gefressen hat (schrecken.js).
// Wenige Zeichenaufrufe: alles, was steht, wird je Stoff und Feld zu einem Netz gebacken (Haufen).
import * as T from 'drei';
import { festerBoden, festeSaeule, festerQuader } from './physik.js?v=r0.4';
import { PALETTE } from './farben.js?v=r0.4';
import { SONNE, WELT, toon, glut } from './stoffe.js?v=r0.4';
import { Bau, vieleck } from './baukasten.js?v=r0.4';
import { Lichter } from './lichter.js?v=r0.4';
import { himmelBauen } from './himmel.js?v=r0.4';
import { NAMEN } from './namen.js?v=r0.4';
import { Haufen, werkstatt } from './werkstatt.js?v=r0.4';
import { schrecken, schreckenStoffe } from './schrecken.js?v=r0.4';

export { Zweiseil as Seile } from './zweiseil.js?v=r0.4';
export { Kampf } from './kampf.js?v=r0.4';
export { KampfTouch as Finger } from './kampftouch.js?v=r0.4';

// Orte: Haltepunkte (p Lage, blick Blickrichtung) und Lichtungen (Mitte der kleineren Gegner)
const M = 1.6;
export const NAME = NAMEN.wald;
export const STEG = 42, HOCH = 36;   // m: Höhe der Siedlung und des Ausgucks, des Hochsitzes im Osten
export const ORTE = {
  siedlung: { p: new T.Vector3(3, STEG + 0.12, 193.6), blick: 0 },
  ausguck: { p: new T.Vector3(0, STEG + 0.12, 97.5), blick: 0 },
  hochsitz: { p: new T.Vector3(89.4, HOCH + 0.12, 85.6), blick: -0.4 },
  west: new T.Vector3(-106, 0, 64), ost: new T.Vector3(115, 0, 26), mitte: new T.Vector3(0, 0, -10),
  nordwest: new T.Vector3(-104, 0, -104), nordost: new T.Vector3(100, 0, -112),
};
export const UEBUNG = [new T.Vector3(-8, 50, 168), new T.Vector3(8, 52, 142)];   // Übungsmasken über der Lücke zum Ausguck
export const START = ORTE.siedlung.p, START_BLICK = ORTE.siedlung.blick;
export const STAUB = PALETTE.staub;
export const RAND = 240;          // m um die Mitte: dahinter trägt der Wind zurück (kampf.js)

const V = (x, y, z) => new T.Vector3(x, y, z);
const HOEHE = 104 * M;

export function gelaendeBauen(szene, welt, { grafik, stufe } = {}) {
  const gruppe = new T.Group(); szene.add(gruppe);
  let saat = 77; const rnd = () => (saat = (saat * 16807) % 2147483647) / 2147483647, zw = (a, b) => a + rnd() * (b - a);
  const H = new Haufen(), B = new Bau({ feld: 130 }), lichter = new Lichter();
  const S = { rinde: toon('rinde', { ton: true, muster: 'rinde' }), laub: toon('laub', { ton: true, muster: null }), boden: toon('erde', { ton: true, muster: 'erde' }), holz: toon('holz', { ton: true }), eisen: toon('eisen', { ton: true }), metall: toon('metall', { ton: true }), stein: toon('stein2', { ton: true }),
    kerze: glut(PALETTE.lampe[0], 1.5), fenster: glut(PALETTE.lampe[1], 1.02), pilz: toon('pilz', { ton: true, muster: null }), kerzenwachs: toon('hell', { ton: true, muster: null }), dunkel: toon('rinde', { ton: true, muster: null }) };
  const staemme = [], stege = []; schreckenStoffe(S); const X = schrecken({ H, B, S, rnd, zw });

  const { stamm, ast, ballen, maske, lage, laterne, banner, strahlenBauen, staubBauen } = werkstatt({ H, B, S, lichter, rnd, zw, welt, staemme, M, HOEHE });

  // ---------- Stämme ----------
  // Innere Bäume: sechs um die Lichtung, dazwischen Platz für den Riesen. Vorn (Süden) der Baum mit dem Ausguck
  const platz = [];
  for (const [w, d, r] of [[0.62, 40, 5.0], [1.42, 46, 5.6], [2.36, 38, 4.7], [3.42, 43, 5.4], [4.36, 38, 5.0], [5.28, 45, 5.7]]) platz.push([Math.sin(w) * d * M, Math.cos(w) * d * M, r * M]);
  platz.push([0, 70 * M, 5.8 * M]);                                                                       // 6: Ausguck
  platz.push([-17 * M, 101 * M, 4.8 * M], [16 * M, 105 * M, 5.0 * M], [-1 * M, 130 * M, 5.2 * M]);       // 7 bis 9: Siedlung
  platz.push([53 * M, 60 * M, 5.0 * M]);                                                                  // 10: Hochsitz im Osten
  const FEST = platz.length, LICHT = [[ORTE.west, 25 * M], [ORTE.ost, 25 * M], [ORTE.nordwest, 24 * M], [ORTE.nordost, 26 * M]];
  const grab = new Map([[1, 1], [3, 1], [5, 1]]);
  platz.forEach(([x, z, r], i) => stamm(x, z, r, { loch: grab.has(i) ? Math.atan2(-z, -x) : null, naht: grab.has(i) ? 0.9 : 0.12 }));
  for (let v = 0; v < 4200 && platz.length < 76; v++) {
    const w = zw(0, 6.283), d = (60 + 98 * Math.sqrt(rnd())) * M, x = Math.sin(w) * d, z = Math.cos(w) * d, r = zw(4.2, 6.3) * M;
    if (Math.abs(x) < 15 * M && z > 40 * M && z < 122 * M) continue;
    if (Math.hypot(x, z - 110 * M) < 34 * M || LICHT.some(([m, f]) => Math.hypot(x - m.x, z - m.z) < f + r)) continue;
    if (platz.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + r + 11.5 * M)) continue;
    platz.push([x, z, r]); stamm(x, z, r, { seg: 22 });
  }
  // dahinter Stämme nur als Bild, der Dunst nimmt sie
  for (let i = 0; i < 120; i++) { const w = i / 120 * 6.283 + zw(-0.02, 0.02), d = zw(168, 262) * M; stamm(Math.sin(w) * d, Math.cos(w) * d, zw(4.5, 7) * M, { seg: 9, stufen: [0, 4, 14, 1e9], fest: false, ton: 0.42 }); }

  // Äste und Dach: über der Lichtung bleibt ein Loch, durch das der Mond fällt
  platz.forEach(([x, z, r], i) => {
    const innen = i < FEST, n = innen ? 5 : 3, w0 = zw(0, 6.3);
    for (let k = 0; k < n; k++) {
      const w = w0 + k / n * 6.283 + zw(-0.4, 0.4), y = zw(50, 84) * M, l = zw(13, 24) * M, d = V(Math.cos(w), 0, Math.sin(w)), p = ast(V(x + d.x * r * 0.5, y, z + d.z * r * 0.5), d, l, zw(0.9, 1.5) * M, zw(0.1, 0.5));
      const e = p[4]; ballen(e.x, e.y + 2, e.z, zw(6, 9.5) * M); if (rnd() < 0.7) ballen(p[3].x + zw(-8, 8), p[3].y + 4, p[3].z + zw(-8, 8), zw(4.5, 7) * M);
      if (innen && rnd() < 0.6) { const h = zw(8, 24); B.rohr(S.dunkel, [V(p[2].x, p[2].y, p[2].z), V(p[2].x + 0.5, p[2].y - h * 0.5, p[2].z + 0.3), V(p[2].x, p[2].y - h, p[2].z)], 0.16, { seiten: 4 }); }
    }
    ballen(x, HOEHE - 7 * M, z, zw(12, 16) * M, 0.32, 0.5);
    // Baumpilze wie Stufen am Stamm: geben den Stämmen Höhe und Rundung
    if (i < 44) for (let k = 0, w = zw(0, 6.3), y = zw(7, 30); k < (innen ? 9 : 5); k++, y += zw(2, 9), w += zw(-0.5, 0.7)) {
      const q = r * (1 - 0.38 * y / HOEHE) + 0.02, c = Math.cos(w), s = Math.sin(w), g = zw(0.6, 1.9), t = zw(0.42, 0.56);
      B.turm(S.pilz, x + c * q, z + s * q, vieleck(9, g), [[0.3, y - g * 0.4], [1, y - 0.05], [0.9, y + 0.12]], { ton: [t, t, t] });
    }
  });

  // ---------- Boden ----------
  festerBoden(welt, 0);
  { const R = [0, 8, 16, 26, 38, 52, 66, 82, 100, 124, 152, 188, 240, 320, 450], N = 40, pos = [], nor = [], tn = [], uv = [], idx = [];
    R.forEach((d, j) => { for (let i = 0; i <= N; i++) { const w = (i % N) / N * 6.283, x = Math.sin(w) * d, z = Math.cos(w) * d, weg = Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06) * 0.5 + Math.sin(x * 0.31 + z * 0.23) * 0.3, k = 0.42 + 0.09 * weg; pos.push(x, 0, z); nor.push(0, 1, 0); tn.push(k * 1.02, k, k, 0); uv.push(0, 0); } });
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    H.dazu(S.boden, 0, 0, { pos, nor, ton: tn, uv, idx }); }
  const frei = (x, z, ab = 1.5) => !platz.some(([a, b, c]) => Math.hypot(a - x, b - z) < c * 1.35 + ab);
  // Moospolster, Grasbüschel, Farne, Steine
  for (let i = 0; i < 190; i++) { const w = zw(0, 6.283), d = 22 + 190 * Math.sqrt(rnd()), x = Math.sin(w) * d, z = Math.cos(w) * d; ballen(x, 0, z, zw(0.9, 4.2), zw(0.36, 0.52), 0.24); }
  const halm = (x, z, g, art) => { const n = art ? 7 : 5, pos = [], nor = [], tn = [], uv = [], idx = [];
    for (let i = 0; i < n; i++) { const w = i / n * 6.283 + rnd(), c = Math.cos(w), s = Math.sin(w), l = g * zw(0.7, 1.1), h = l * (art ? 0.55 : 1), a = art ? l * 0.9 : l * 0.4, b = g * (art ? 0.13 : 0.05), o = pos.length / 3, k = zw(0.42, 0.62);
      pos.push(x - s * b, 0, z + c * b, x + s * b, 0, z - c * b, x + c * a * 0.55 - s * b, h, z + s * a * 0.55 + c * b, x + c * a * 0.55 + s * b, h, z + s * a * 0.55 - c * b, x + c * a * 1.2, h * (art ? 0.62 : 1.3), z + s * a * 1.2);
      for (let q = 0; q < 5; q++) { nor.push(c * 0.3, 0.9, s * 0.3); const f = q < 2 ? k * 0.6 : k; tn.push(f, f, f, 0); uv.push(0, 0); } idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
    H.dazu(S.gras, x, z, { pos, nor, ton: tn, uv, idx }); };
  S.gras = toon('laub', { ton: true, muster: null, beidseitig: true });
  S.gras.maskNode = T.TSL.positionWorld.sub(T.TSL.cameraPosition).length().greaterThan(3.2);   // kein Halm direkt vor der Kamera
  for (let i = 0; i < 1250; i++) { const w = zw(0, 6.283), d = 8 + 185 * Math.sqrt(rnd()), x = Math.sin(w) * d, z = Math.cos(w) * d; if (frei(x, z, 0)) halm(x, z, i % 3 ? zw(0.4, 1) : zw(1.2, 2.8), i % 3 === 0); }

  // ---------- Spuren des Ordens ----------
  S.dach = toon('schindel', { ton: true, muster: 'ziegel' });
  S.tuch = S.haut;
  S.maske = toon('maske', { ton: true, muster: null, beidseitig: true });
  // drei große, umgestürzte Masken am Rand der Lichtung, halb im Moos
  for (const [x, z, r, g, n, q] of [[-46, 24, 5.6, 1.9, -0.55, 0.3], [49, -21, 4.6, -1.1, -0.9, -0.5], [21, -92, 6.6, 0.1, -0.35, 0.22]]) { maske(lage(V(x, r * 0.5, z), g, n, q), r, 0.5); festeSaeule(welt, V(x, r * 0.5, z), r * 0.6, r * 0.8); ballen(x + r * 0.5, 0, z + 1.4, r * 0.8, 0.45, 0.4); ballen(x - r * 0.6, 0, z - 1, r * 0.6, 0.4, 0.4); }
  // Beisetzungsbäume: der Stamm klafft auf, darin Rippen und einer, der noch nicht zugenäht ist. Kerzen davor, darüber eine große Maske und
  // eine Schnur mit Hautfetzen, Ranken kriechen heraus
  for (const i of grab.keys()) {
    const [x, z, r] = platz[i], l = Math.hypot(x, z), nx = -x / l, nz = -z / l, tx = -nz, tz = nx, P = (a, y, b) => V(x + nx * (r + a) + tx * b, y, z + nz * (r + a) + tz * b);
    for (let k = -9; k <= 9; k++) { const q = P(2.6 + Math.abs(k) * 0.12 + zw(-0.7, 0.7), 0, k * 0.55), h = zw(0.2, 0.9); B.rund(S.kerzenwachs, q.x, q.z, 0.1, 0.09, 0, h, { seiten: 6, ton: [0.72, 0.7, 0.66] }); B.turm(S.kerze, q.x, q.z, vieleck(4, 0.05), [[1, h], [1.1, h + 0.07], [0.05, h + 0.24]], {}); }
    lichter.laterne(P(2.8, 1.6, 0), 14, 2.4); X.schlund(P, { h: 12.4, w: 3, tief: r * 0.5, vor: 0.8 }); X.sack(P(0.2, 11, 0), 1.6, 4.6);
    for (let k = 0; k < 7; k++) { const w = Math.atan2(nz, nx) + (k - 3) * 0.36 + zw(-0.1, 0.1); X.ranke(x + Math.cos(w) * r * 1.15, z + Math.sin(w) * r * 1.15, w, zw(11, 24), zw(0.4, 0.8)); }
    { const gier = Math.atan2(nx, nz); maske(lage(P(0.8, 13.6, 0), gier, 0.14), 2.6, 0.6); for (const s of [-1, 1]) maske(lage(P(0.4, 10.4, s * 4.7), gier + s * 0.45, 0.1, s * 0.12), 1.2, 0.56, 0); }
    const seil = []; for (let k = 0; k <= 10; k++) { const u = k / 10; seil.push(P(1.9 - 2.6 * (u - 0.5) ** 2, 19 - 2.4 * 4 * u * (1 - u) * 0.6, (u - 0.5) * 13)); }
    B.rohr(S.eisen, seil, 0.06, { seiten: 4 });
    for (let k = 1; k < 10; k++) { const p = seil[k], l = zw(1.6, 3.2), t = zw(0.42, 0.6), q = (u, y) => [p.x + tx * u, y, p.z + tz * u]; B.flaeche(S.tuch, [q(-0.42, p.y), q(0.42, p.y), q(0.36, p.y - l), q(0, p.y - l - 0.4), q(-0.36, p.y - l)], [t, t, t]); }
  }
  // Wo sie hausen: Reste, dahinter Bäume, an denen der Orden seinen Vorrat aufhängt
  { const vorrat = (m, weit, zahl) => { const nah = platz.map(([x, z, r], i) => ({ x, z, r, i, d: Math.hypot(x - m.x, z - m.z) })).filter(q => q.d < weit && q.i !== 6).sort((a, b) => a.d - b.d).slice(0, zahl);
      for (const q of nah) for (let k = 0; k < 2; k++) { const w = Math.atan2(m.z - q.z, m.x - q.x) + zw(-0.7, 0.7), d = V(Math.cos(w), 0, Math.sin(w)), y = zw(19, 40) + k * 13, p = ast(V(q.x + d.x * q.r * 0.6, y, q.z + d.z * q.r * 0.6), d, zw(12, 19), zw(0.7, 1.1), zw(0.1, 0.3)); for (const j of [2, 3, 4]) if (rnd() < 0.8) X.sack(V(p[j].x, p[j].y - 0.3, p[j].z), zw(2.5, 11), zw(2.3, 3.4)); }
      for (let k = 0; k + 1 < nah.length; k += 2) { const a = nah[k], b = nah[k + 1], zu = (q, o, y, s) => { const w = Math.atan2(o.z - q.z, o.x - q.x); return V(q.x + Math.cos(w) * q.r * s, y, q.z + Math.sin(w) * q.r * s); }, l = Math.hypot(a.x - b.x, a.z - b.z); if (l > 62) continue; const y = zw(20, 30), A = zu(a, b, y, 0.85), C = zu(b, a, y + zw(-3, 3), 0.85), M1 = V().lerpVectors(A, C, 0.3), M2 = V().lerpVectors(A, C, 0.68), t = zw(8, 11), D1 = M1.clone().setY(M1.y - t), D2 = M2.clone().setY(M2.y - t * 0.9);
        X.haut(M1, M2, D2, D1, 1.6); for (const [e, f] of [[A, M1], [C, M2], [V(A.x, A.y - t - 5, A.z), D1], [V(C.x, C.y - t - 5, C.z), D2]]) B.rohr(S.strick, [e, f], 0.09, { seiten: 4 }); } };
    for (const [m, weit, zahl, haufen] of [[ORTE.west, 66, 4, 3], [ORTE.ost, 66, 4, 3], [ORTE.nordwest, 64, 4, 3], [ORTE.nordost, 68, 4, 4], [ORTE.mitte, 82, 6, 6]]) {
      vorrat(m, weit, zahl); for (let k = 0; k < haufen; k++) { const w = k / haufen * 6.283 + zw(-0.5, 0.5), d = zw(15, 27); X.reste(m.x + Math.cos(w) * d, m.z + Math.sin(w) * d, zw(2.4, 4.2), 17); } for (let k = 0; k < 6; k++) { const w = zw(0, 6.283), d = zw(6, 30); X.reste(m.x + Math.cos(w) * d, m.z + Math.sin(w) * d, zw(1, 1.8), 4); }
    }
    // Der Flug von der Siedlung zum Ausguck führt an den ersten vorbei
    for (const i of [6, 7, 8]) { const [x, z, r] = platz[i]; for (const s of [-1, 1]) { const w = -Math.PI / 2 + s * zw(0.9, 1.3), d = V(Math.cos(w), 0, Math.sin(w)), p = ast(V(x + d.x * r * 0.6, zw(58, 70), z + d.z * r * 0.6), d, 14, 0.9, 0.2); for (const j of [2, 4]) X.sack(V(p[j].x, p[j].y - 0.3, p[j].z), zw(6, 15), zw(2.4, 3.2)); } } }
  // ---------- Bauten der Jäger ----------
  const umfang = (r, y) => r * (1 - 0.38 * y / HOEHE);
  // Bohlen rund um einen Stamm, Streben darunter, Geländer mit Lücken (offen = Winkel), Laternen in den Winkeln lampen
  const rundsteg = (i, y, lampen, tief = 7.5, offen = []) => { const [x, z, r] = platz[i], ri = umfang(r, y) * 0.93, ra = r + tief, N = Math.round(ra * 2), Q = (w, d, h) => [x + Math.cos(w) * d, h, z + Math.sin(w) * d];
    const auf = w => offen.some(o => Math.abs(Math.atan2(Math.sin(w - o), Math.cos(w - o))) < 4.2 / ra);
    for (let i = 0; i < N; i++) { const a = -i / N * 6.283, b = -(i + 0.95) / N * 6.283, c = -(i + 1) / N * 6.283, v = zw(0.84, 1.12), t = [0.5 * v, 0.5 * v, 0.5 * v], rr = ra + zw(-0.18, 0.1);
      B.flaeche(S.holz, [Q(a, ri, y), Q(a, rr, y), Q(b, rr, y), Q(b, ri, y)], t); B.flaeche(S.holz, [Q(b, ri, y - 0.35), Q(b, rr, y - 0.35), Q(a, rr, y - 0.35), Q(a, ri, y - 0.35)], [0.36, 0.36, 0.36]); B.flaeche(S.holz, [Q(a, rr, y - 0.35), Q(b, rr, y - 0.35), Q(b, rr, y), Q(a, rr, y)], t, 0.6);
      if (i % 3 === 0) { B.balken(S.holz, V(...Q(a, ra - 0.7, y - 0.35)), V(...Q(a, ri, y - tief * 1.15)), 0.46); B.balken(S.holz, V(...Q(a, ri + tief * 0.45, y - 0.4)), V(...Q(a, ri, y - tief * 0.62)), 0.3); }
      if (!auf(a)) { B.balken(S.holz, V(...Q(a, ra - 0.25, y)), V(...Q(a, ra - 0.25, y + 1.15)), 0.13); if (!auf(c)) for (const h of [0.55, 1.08]) B.balken(S.holz, V(...Q(a, ra - 0.25, y + h)), V(...Q(c, ra - 0.25, y + h)), 0.07); } }
    for (const d of [ra - 1.2, ri + 1.4]) for (let i = 0; i < N; i++) B.balken(S.holz, V(...Q(-i / N * 6.283, d, y - 0.5)), V(...Q(-(i + 1) / N * 6.283, d, y - 0.5)), 0.24, 0.3, { ton: [0.4, 0.4, 0.4] });
    festeSaeule(welt, V(x, y - 0.17, z), 0.17, ra); stege.push({ x, z, y, r: ra });
    for (const w of lampen) laterne(x + Math.cos(w) * (ra - 0.7), y, z + Math.sin(w) * (ra - 0.7)); return ra; };
  // Hängebrücke zwischen zwei Rundstegen; bis < 1 = abgerissen, das Ende hängt hinunter
  const bruecke = (i, j, y, ra, rb, bis = 1, br = 1.5) => { const [x0, z0] = platz[i], [x1, z1] = platz[j], l0 = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l0, dz = (z1 - z0) / l0, l = l0 - ra - rb + 0.5, ax = x0 + dx * (ra - 0.25), az = z0 + dz * (ra - 0.25), n = Math.round(l / 0.62), nb = Math.round(n * bis), qx = -dz, qz = dx;
    const hoehe = u => y - 0.09 - (bis === 1 ? 0.5 * Math.sin(u * Math.PI) ** 2 * 0.4 : 0.9 * (u / bis) ** 2 * 0.5), G = [[], []];
    for (let k = 0; k <= nb; k++) { const u = k / n, m = V(ax + dx * l * u, hoehe(u), az + dz * l * u), t = zw(0.4, 0.56), b = br - 0.07 + zw(-0.06, 0.06);
      if (rnd() > 0.04) B.balken(S.holz, V(m.x - qx * b, m.y, m.z - qz * b), V(m.x + qx * b, m.y + zw(-0.03, 0.03), m.z + qz * b), 0.52, 0.09, { ton: [t, t, t] });
      if (k % 2 === 0) for (const s of [0, 1]) { const c = s ? 1 : -1, h = V(m.x + qx * (br - 0.03) * c, m.y + 1.1, m.z + qz * (br - 0.03) * c); G[s].push(h); if (k % 4 === 0) B.balken(S.seil, V(h.x, m.y, h.z), h, 0.045); } }
    for (const g of G) if (g.length > 1) B.rohr(S.seil, g, 0.06, { seiten: 4 });
    if (bis < 1) { let p = V(ax + dx * l * bis, hoehe(bis), az + dz * l * bis); for (let k = 0; k < 14; k++) { const t = zw(0.38, 0.54), q = V(p.x + dx * 0.12, p.y - 0.62, p.z + dz * 0.12), dreh = zw(-0.3, 0.3); if (rnd() > 0.15) B.balken(S.holz, V(q.x - qx * br, q.y - dreh, q.z - qz * br), V(q.x + qx * br, q.y + dreh, q.z + qz * br), 0.09, 0.48, { ton: [t, t, t] }); p = q; } }
    const L = l * bis; festerQuader(welt, V(ax + dx * L / 2, y - 0.2, az + dz * L / 2), V(br + 0.05, 0.12, L / 2), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(dx, dz))); };
  // Haus: Wände aus Bohlen, Fachwerk, steiles Schindeldach mit Überstand. Tür und Fenster in Menschengröße. gier = Richtung der Tür
  const haus = (x, y, z, gier, b = 6, t = 5, h = 3.4) => { const m = new T.Matrix4().makeRotationY(gier).setPosition(x, y, z), P = (a, c, d) => V(a, c, d).applyMatrix4(m), Q = (a, c, d) => { const v = P(a, c, d); return [v.x, v.y, v.z]; }, D = [0.34, 0.34, 0.34];
    B.quader(S.holz, new T.Matrix4().makeRotationY(gier).setPosition(x, y + h / 2, z), b / 2, h / 2, t / 2, { fase: 0.06, ton: [0.46, 0.45, 0.44] });
    for (const s of [-1, 1]) for (const f of [-1, 1]) B.balken(S.holz, P(s * b / 2, 0, f * t / 2), P(s * b / 2, h + 0.1, f * t / 2), 0.26, 0.26, { ton: D });
    for (const c of h > 4.6 ? [0.12, h * 0.52, h] : [0.12, h]) for (const f of [-1, 1]) { B.balken(S.holz, P(-b / 2, c, f * t / 2), P(b / 2, c, f * t / 2), 0.2, 0.22, { ton: D }); B.balken(S.holz, P(f * b / 2, c, -t / 2), P(f * b / 2, c, t / 2), 0.2, 0.22, { ton: D }); }
    const g = h + b * 0.62, o = 0.75, N = Math.round(b * 1.1); for (const s of [-1, 1]) for (let k = 0; k < N; k++) { const u0 = k / N, u1 = Math.min(1, (k + 1.12) / N), x0 = s * (b / 2 + o) * (1 - u0), x1 = s * (b / 2 + o) * (1 - u1), y0 = h - 0.5 + (g - h + 0.5) * u0 + 0.12, y1 = h - 0.5 + (g - h + 0.5) * u1, d = t / 2 + o, p = [Q(x0, y0, d), Q(x0, y0, -d), Q(x1, y1, -d), Q(x1, y1, d)], v = zw(0.42, 0.56), w = [v, v, v]; B.flaeche(S.dach, s > 0 ? p : p.reverse(), w); const q = [Q(x0, y0 - 0.12, d), Q(x0, y0 - 0.12, -d), Q(x0, y0, -d), Q(x0, y0, d)]; B.flaeche(S.dach, s > 0 ? q : q.reverse(), w, 0.5); }
    for (const f of [-1, 1]) { const p = [Q(-b / 2, h, f * t / 2), Q(b / 2, h, f * t / 2), Q(0, g - 0.25, f * t / 2)]; B.flaeche(S.holz, f > 0 ? p : p.reverse(), [0.42, 0.41, 0.4]); for (const s of [-1, 1]) B.balken(S.holz, P(s * (b / 2 + o), h - 0.55, f * (t / 2 + o)), P(0, g + 0.05, f * (t / 2 + o)), 0.16, 0.26, { ton: D }); }
    const tafel = (a, c, br, ho, z, stoff, ton) => B.flaeche(stoff, [Q(a - br / 2, c, z), Q(a + br / 2, c, z), Q(a + br / 2, c + ho, z), Q(a - br / 2, c + ho, z)], ton), v = t / 2 + 0.05;
    const fenster = (a, c) => { tafel(a, c, 0.95, 1.05, v, S.fenster); for (const q of [[a, c, a, c + 1.05], [a - 0.5, c + 0.52, a + 0.5, c + 0.52], [a - 0.52, c - 0.02, a - 0.52, c + 1.1], [a + 0.52, c - 0.02, a + 0.52, c + 1.1], [a - 0.6, c + 1.1, a + 0.6, c + 1.1], [a - 0.6, c - 0.04, a + 0.6, c - 0.04]]) B.balken(S.holz, P(q[0], q[1], v + 0.03), P(q[2], q[3], v + 0.03), 0.09, 0.09, { ton: D }); };
    tafel(-b * 0.22, 0, 1.15, 2.15, v, S.dunkel, [0.26, 0.26, 0.26]); for (const [a, c] of [[-b * 0.22 - 0.63, 1.1], [-b * 0.22 + 0.63, 1.1]]) B.balken(S.holz, P(a, 0, v), P(a, 2.25, v), 0.13, 0.13, { ton: D }); B.balken(S.holz, P(-b * 0.22 - 0.75, 2.25, v), P(-b * 0.22 + 0.75, 2.25, v), 0.16, 0.16, { ton: D });
    fenster(b * 0.22, 1.05); if (h > 4.6) { fenster(-b * 0.22, h * 0.52 + 0.85); fenster(b * 0.22, h * 0.52 + 0.85); }
    lichter.laterne(P(b * 0.22, 1.5, t / 2 + 0.8), 7, 0.9); festerQuader(welt, V(x, y + h / 2 + 0.5, z), V(b / 2, h / 2 + 0.5, t / 2), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), gier)); };
  // Haus am Stamm i in Richtung w auf Höhe y: eigenes Deck auf Streben, wie ein Schwalbennest
  const nest = (i, w, y, b = 5, t = 4, h = 3.2) => { const [x, z, r] = platz[i], q = umfang(r, y), c = Math.cos(w), s = Math.sin(w), d = q + t / 2 - 0.5, gier = Math.atan2(c, s), m = new T.Matrix4().makeRotationY(gier).setPosition(x + c * (d + 0.9), y - 0.18, z + s * (d + 0.9)), P = (a, e, f) => V(a, e, f).applyMatrix4(m);
    B.quader(S.holz, m, b / 2 + 0.9, 0.18, t / 2 + 1.3, { fase: 0.05, ohne: '', ton: [0.44, 0.44, 0.44] }); festerQuader(welt, V(x + c * (d + 0.9), y - 0.18, z + s * (d + 0.9)), V(b / 2 + 0.9, 0.18, t / 2 + 1.3), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), gier));
    for (const a of [-1, 1]) { B.balken(S.holz, P(a * b * 0.42, -0.2, t / 2 + 0.9), P(a * b * 0.3, -t * 1.25, -t / 2 - 1), 0.34); B.balken(S.holz, P(a * (b / 2 + 0.75), 0.18, t / 2 + 1.15), P(a * (b / 2 + 0.75), 1.25, t / 2 + 1.15), 0.12); }
    B.balken(S.holz, P(-b / 2 - 0.75, 1.2, t / 2 + 1.15), P(b / 2 + 0.75, 1.2, t / 2 + 1.15), 0.08); haus(x + c * d, y, z + s * d, gier, b, t, h); };
  S.seil = toon('seil', { ton: true, muster: null });
  // Banner der Jäger: rostrotes, verblichenes Tuch mit einem hellen Schnitt quer hindurch
  S.banner = toon('banner', { ton: true, muster: null, beidseitig: true }); S.schnitt = toon('hell', { ton: true, muster: null, beidseitig: true });
  { const y = STEG, S0 = -Math.PI / 2, N0 = Math.PI / 2, zu = (i, j) => Math.atan2(platz[j][1] - platz[i][1], platz[j][0] - platz[i][0]);
    const A = rundsteg(6, y, [0.6, 2.54, 3.7, 5.7], 8, [S0, N0, 0, Math.PI, zu(6, 7), zu(6, 8)]), a = rundsteg(7, y, [2.4, 5.2], 8, [zu(7, 6), zu(7, 8), zu(7, 9), -1]), b = rundsteg(8, y, [0.7, 4.2], 8, [zu(8, 6), zu(8, 7), zu(8, 9), -2.1]), c = rundsteg(9, y, [3.7, 5.7], 9, [S0, S0 - 0.35, S0 + 0.35, zu(9, 7), zu(9, 8)]); rundsteg(10, HOCH, [0.4, 4.0], 7, [S0 + 0.4, S0, S0 + 0.8]);
    bruecke(7, 9, y, a, c); bruecke(9, 8, y, c, b); bruecke(7, 8, y, a, b); bruecke(8, 6, y, b, A, 0.3); bruecke(6, 7, y, A, a, 0.18);
    // obere Ebene: schmaler Steg, eine zweite Brücke, darüber Häuser wie Nester
    { const o = y + 15, a2 = rundsteg(7, o, [0.9], 4, [zu(7, 8)]), b2 = rundsteg(8, o, [2.4], 4, [zu(8, 7)]); bruecke(7, 8, o, a2, b2, 1, 1.1); rundsteg(6, y + 20, [1.2], 3.4, [S0]); }
    const am = (i, w, b, t, h) => { const [x, z, r] = platz[i], q = umfang(r, y) + t / 2 - 0.3, c = Math.cos(w), s = Math.sin(w); haus(x + c * q, y, z + s * q, Math.atan2(c, s), b, t, h); };
    am(9, 0.75, 6.5, 5, 5.6); am(9, 2.45, 6, 5, 3.6); am(7, 3.3, 6.5, 5, 5.4); am(7, 0.55, 5, 4.4, 3.4); am(8, -0.1, 6, 5, 3.6); am(8, 2.75, 5.4, 4.6, 5.2);
    nest(7, 1.25, y + 24, 5.5, 4.2, 3.3); nest(8, 1.95, y + 25, 6, 4.4, 5); nest(7, 0.1, y + 33, 4.6, 3.8, 3); nest(8, 3.3, y + 34, 4.6, 3.8, 3); nest(9, -0.7, y + 14, 5.4, 4.2, 3.3); nest(9, -2.5, y + 18, 5.4, 4.2, 5); nest(6, 1.9, y + 11, 5, 4, 3.2);
    // Trophäen: abgeschlagene Masken an den Stämmen, Banner am Ausguck und über der Siedlung
    { const [x, z, r] = platz[9]; maske(lage(V(x, 53, z - umfang(r, 53) - 0.3), Math.PI, 0.12, 0.08), 2.6, 0.56); for (const u of [-1, 1]) maske(lage(V(x + u * 4.6, 51.5, z - umfang(r, 51) + 1.1), Math.PI - u * 0.6, 0.12, u * 0.2), 1.4, 0.52, 0); }
    { const [x, z, r] = platz[7]; maske(lage(V(x + 1.5, y + 11.5, z + umfang(r, y + 11) + 0.2), 0.1, 0.1, 0.14), 1.7, 0.52); } { const [x, z, r] = platz[8]; maske(lage(V(x - 1, y + 10.5, z + umfang(r, y + 10) + 0.2), -0.05, 0.1, -0.1), 1.9, 0.52); }
    for (const [i, h, l, n] of [[6, y + 17, 10, 0], [7, y + 32, 9, 0], [8, y + 33, 9, 0], [9, y + 21, 10, 1]]) { const [x, z, r] = platz[i]; banner(x + (n ? 0 : i === 7 ? -3 : i === 8 ? 3 : 0), h, z + (n ? -1 : 1) * (umfang(r, h - l) + 0.35), n ? Math.PI : 0, l); }
    // Seile mit Lämpchen zwischen den Kronen
    for (const [i, j] of [[7, 8], [8, 9], [9, 7]]) { const p = platz[i], q = platz[j], l = []; for (let k = 0; k <= 16; k++) { const u = k / 16; l.push(V(p[0] + (q[0] - p[0]) * u, y + 11.5 - 5 * 4 * u * (1 - u) * 0.5, p[1] + (q[1] - p[1]) * u)); if (k > 1 && k < 15 && k % 2 === 0) lichter.birne(V(l[k].x, l[k].y - 0.14, l[k].z)); } B.rohr(S.seil, l, 0.04, { seiten: 4 }); }
    { const [x, z, r] = platz[9]; for (const [dx, dz] of [[-9, -10.5], [-7.8, -11.2], [-8.6, -9.4], [10, -8.8], [11.2, -7.6]]) { const g = zw(0.8, 1.3); B.kiste(S.holz, x + dx, z + dz, g, g, y, y + g, { dreh: zw(0, 1), ton: [0.46, 0.45, 0.44] }); } }
  }

  X.saeckeBauen(gruppe); B.backen(gruppe, { schatten: s => s !== S.kerze && s !== S.fenster && s !== S.strick });
  H.backen(gruppe, s => s === S.rinde);
  lichter.bauen(gruppe);

  strahlenBauen(gruppe, [[-26, -32, 24], [16, 6, 34], [-54, 42, 20], [54, -54, 24], [6, -102, 28], [-14, 150, 22], [30, 118, 18]]);
  staubBauen(gruppe);
  const kuppel = himmelBauen(szene);
  WELT.dunstOben.value = 26; WELT.dunstUnten.value = -20; WELT.weite.value = 230; WELT.nass.value = 0;
  if (grafik) {
    grafik.tagLicht(SONNE, { mitte: V(0, 60, 40), feld: 225, weit: 420, zahlen: WELT.lampenZahl });
    grafik.kamera.far = 1800; grafik.kamera.near = 0.1; grafik.kamera.updateProjectionMatrix();
  }
  const bild = (dt, kamera, fuss) => { WELT.zeit.value += dt; kuppel.position.copy(kamera.position); lichter.bild(kamera, fuss); };
  // Übungsmasken an langen Seilen (kampf.js zerschlägt sie), eigene Netze, damit sie verschwinden können
  S.dunkelSeil = toon('seil', { muster: null });
  const uebung = UEBUNG.map((p, i) => { const h = new Haufen(), g = new T.Group(), alt = H.dazu; H.dazu = (...a) => h.dazu(...a); maske(lage(V(0, 0, 0), 0, 0.1, i % 2 ? 0.1 : -0.12), 1.9, 0.6); H.dazu = alt; h.backen(g); const l = 44; g.add(new T.Mesh(new T.CylinderGeometry(0.05, 0.05, l, 4).translate(0, l / 2 + 2.4, 0), S.dunkelSeil)); g.position.copy(p); g.traverse(n => { n.matrixAutoUpdate = true; n.castShadow = false; }); szene.add(g); return { p: g.position, netz: g }; });
  return { gruppe, anker: [], staemme, bild, ORTE, STEG, uebung, stege, flecken: X.flecken, tropfen: X.tropfen, saecke: X.saecke, leute: [[6.6, STEG, 191.4, 2.6], [-24, STEG, 174, 0.4], [21, STEG, 180.4, -0.5]] };
}
