// Die Stadt der Vesper: ein Wald aus Grabtürmen, in jeder Nische ein Toter, davor eine Kerze. Gebaut für die Toten, die Lebenden
// wohnen dazwischen. Im Südosten kommt man an, die Unterstadt führt nach Westen zur Kanzel, davor liegt der große Platz, dahinter
// der Dom, der um einen hohlen Baum gewachsen ist. Namen stehen in namen.js, der Ablauf in kampf.js und etappen.js.
// Gleiche Schnittstelle wie wald.js. Jeder Turm ist ein fester Zylinder { x, z, r, h }: Seile, Ausweichen und Zielhilfe arbeiten
// damit genau wie mit Baumstämmen. Die Nischen sind gerechnet (stoffe.js, nischen), nicht gebaut.
import * as T from 'drei';
import { festerBoden, festeSaeule, festerQuader } from './physik.js?v=r0.4';
import { PALETTE } from './farben.js?v=r0.4';
import { SONNE, WELT, NISCHE, toon, glut } from './stoffe.js?v=r0.4';
import { Bau, vieleck } from './baukasten.js?v=r0.4';
import { Lichter } from './lichter.js?v=r0.4';
import { himmelBauen } from './himmel.js?v=r0.4';
import { NAMEN } from './namen.js?v=r0.4';
import { Haufen, werkstatt } from './werkstatt.js?v=r0.4';
import { schrecken, schreckenStoffe } from './schrecken.js?v=r0.4';

export { Zweiseil as Seile } from './zweiseil.js?v=r0.4';
export { Kampf } from './kampf.js?v=r0.4';
export { KampfTouch as Finger } from './kampftouch.js?v=r0.4';

const V = (x, y, z) => new T.Vector3(x, y, z), M = 1.6, HOEHE = 104 * M;
export const NAME = NAMEN.stadt, STIMMUNG = 'abend';
export const STEG = 42;          // m: Höhe der Terrassen (Ankunft, Kanzel)
export const ORTE = {
  ankunft: { p: V(142.2, STEG + 0.12, 166.6), blick: 2.08 },
  kanzel: { p: V(0, STEG + 0.12, 94.5), blick: 0 },
  west: V(-106, 0, 64), mitte: V(0, 0, -10),
};
export const START = ORTE.ankunft.p, START_BLICK = ORTE.ankunft.blick;
export const STAUB = PALETTE.staub;
export const RAND = 240;

// Türme: [x, z, r, Höhe, Krone]. Krone: 0 gebrochen mit totem Baum, 1 Kuppel mit Licht, 2 Schieferkegel
const TUERME = [
  [44, 50, 8.4, 128, 2], [74, 9, 9, 146, 1], [47, -50, 8, 118, 0], [-47, -50, 8, 122, 0], [-74, 9, 9, 150, 1], [-44, 50, 8.4, 132, 2],   // 0 bis 5: um den Platz
  [0, 112, 9.3, 138, 1],                                                                                                                 // 6: Kanzel
  [158, 158, 9.2, 126, 1],                                                                                                               // 7: Ankunft
  [80, 214, 8.2, 134, 0], [28, 219, 8.6, 142, 2], [-29, 166, 8, 136, 0],                                                                 // 8 bis 10: mit Särgen
  [118, 198, 8, 128, 2], [110, 148, 7.6, 116, 0], [70, 164, 8, 140, 1], [23, 168, 7.6, 120, 2], [-24, 212, 8.4, 130, 1], [-66, 194, 8, 138, 2],   // 11 bis 16: Unterstadt
];
// Särge auf Konsolen über der Unterstadt: Turm und Richtung (Winkel), in der Reihenfolge des Flugs
const SAERGE = [[8, -Math.PI / 2 - 0.15], [9, -Math.PI / 2 - 0.35], [10, -0.25]], SARGHOEHE = 47;
export const UEBUNG = SAERGE.map(([i, w]) => { const [x, z, r] = TUERME[i]; return V(x + Math.cos(w) * (r + 2.7), SARGHOEHE + 1.1, z + Math.sin(w) * (r + 2.7)); });

export function gelaendeBauen(szene, welt, { grafik } = {}) {
  const gruppe = new T.Group(); szene.add(gruppe);
  let saat = 4711; const rnd = () => (saat = (saat * 16807) % 2147483647) / 2147483647, zw = (a, b) => a + rnd() * (b - a);
  const H = new Haufen(200), B = new Bau({ feld: 200 }), lichter = new Lichter();
  const S = { rinde: toon('rinde', { ton: true, muster: 'rinde' }), laub: toon('laub', { ton: true, muster: null }), dunkel: toon('rinde', { ton: true, muster: null }), holz: toon('holz', { ton: true }), eisen: toon('eisen', { ton: true, muster: null }), seil: toon('seil', { ton: true, muster: null }),
    nischen: toon('grab', { ton: true, muster: 'nischen' }), mauer: toon('grab', { ton: true, muster: 'mauer' }), glatt: toon('grab', { ton: true, muster: null }), boden: toon('stein2', { ton: true, muster: 'mauer' }), dach: toon('schindel', { ton: true, muster: 'ziegel' }),
    sarg: toon('sarg', { ton: true, muster: null }), maske: toon('maske', { ton: true, muster: null, beidseitig: true }), banner: toon('banner', { ton: true, muster: null, beidseitig: true }), tuch: toon('banner', { ton: true, muster: null, beidseitig: true }), schnitt: toon('hell', { ton: true, muster: null, beidseitig: true }),
    kerze: glut(PALETTE.lampe[0], 1.5), fenster: glut(PALETTE.lampe[1], 1.02), wachs: toon('hell', { ton: true, muster: null }), nacht: toon('dunkel', { ton: true, muster: null }) };
  schreckenStoffe(S); for (const n of ['fleisch', 'knochen', 'haut', 'strick', 'dunkel', 'holz', 'eisen', 'seil', 'sarg', 'banner', 'schnitt', 'kerze', 'fenster', 'wachs', 'nacht', 'laub', 'rinde', 'boden']) S[n].weit = true;   // je ein Netz für die ganze Stadt
  const staemme = [], stege = [];
  const { stamm, ast, ballen, maske, lage, strahlenBauen, staubBauen } = werkstatt({ H, B, S, lichter, rnd, zw, welt, staemme, M, HOEHE }), graus = schrecken({ H, B, S, rnd, zw });

  // ---------- Formen ----------
  // Drehkörper: profil = [[Radius, Höhe], …] von unten nach oben, je Abschnitt eine harte Kante, rundum weich. raster = Nischen auf die Wand
  const dreh = (stoff, x, z, profil, seg, { ton = 0.5, raster = 0, y0 = 0, von = 0, bis = Math.PI * 2 } = {}) => {
    const pos = [], nor = [], tn = [], uv = [], idx = [];
    for (let j = 0; j < profil.length - 1; j++) {
      const [r0, h0, t0 = ton] = profil[j], [r1, h1, t1 = t0] = profil[j + 1], dr = r1 - r0, dh = h1 - h0, l = Math.hypot(dr, dh); if (l < 1e-4) continue; const nr = dh / l, ny = -dr / l, ab = pos.length / 3;
      for (let i = 0; i <= seg; i++) { const u = i / seg, w = von + (bis - von) * u, c = Math.cos(w), s = Math.sin(w); for (const [r, h, t] of [[r0, h0, t0], [r1, h1, t1]]) { pos.push(x + c * r, h, z + s * r); nor.push(c * nr, ny, s * nr); tn.push(t, t, t, 0); uv.push(raster ? u * raster * NISCHE.b : w * r, h - y0); } }
      for (let i = 0; i < seg; i++) { const a = ab + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    H.dazu(stoff, x, z, { pos, nor, ton: tn, uv, idx });
  };
  const kerzen = (p, n, breit, tx, tz, tief = 0.7) => { for (let k = 0; k < n; k++) { const a = zw(-breit, breit), b = zw(-tief, tief), x = p.x + tx * a - tz * b, z = p.z + tz * a + tx * b, h = zw(0.2, 0.8); B.rund(S.wachs, x, z, 0.1, 0.09, p.y, p.y + h, { seiten: 5, ton: [0.72, 0.7, 0.66] }); B.turm(S.kerze, x, z, vieleck(4, 0.055), [[1, p.y + h], [1.1, p.y + h + 0.07], [0.05, p.y + h + 0.25]], {}); } };
  // Tuch der Vesper: rostrote Bahn, darauf ein geschlossenes Auge
  const bahn = (p, gier, br, l, auge = true) => { const c = Math.cos(gier), s = Math.sin(gier), q = (a, h, d = 0) => [p.x + c * a + s * d, p.y - h, p.z - s * a + c * d], n = 6; B.balken(S.eisen, V(...q(-br / 2 - 0.3, 0)), V(...q(br / 2 + 0.3, 0)), 0.18);
    for (let k = 0; k < n; k++) { const h0 = l * k / n, h1 = l * (k + 1) / n, d0 = 0.3 * Math.sin(k * 1.3) + 0.2, d1 = 0.3 * Math.sin((k + 1) * 1.3) + 0.2, t = 0.5 - 0.02 * k; B.flaeche(S.banner, k === n - 1 ? [q(-br / 2, h0, d0), q(-br / 2, h1 + 0.6, d1), q(-br / 4, h1 - 0.7, d1), q(0, h1 + 0.9, d1), q(br / 4, h1 - 0.5, d1), q(br / 2, h1 + 0.4, d1), q(br / 2, h0, d0)] : [q(-br / 2, h0, d0), q(-br / 2, h1, d1), q(br / 2, h1, d1), q(br / 2, h0, d0)], [t, t, t]); }
    if (auge) { const y = l * 0.4, r = br * 0.32, d = 0.62; for (let k = 0; k < 8; k++) { const a = -1 + k / 4, b = a + 0.25, f = u => y + r * 0.62 * (1 - u * u); B.flaeche(S.schnitt, [q(a * r, f(a) - 0.1, d), q(a * r, f(a) + 0.14, d), q(b * r, f(b) + 0.14, d), q(b * r, f(b) - 0.1, d)], [0.42, 0.4, 0.37]); } for (const a of [-0.55, 0, 0.55]) { const h = y + r * 0.62 * (1 - a * a) + 0.2; B.flaeche(S.schnitt, [q(a * r - 0.07, h, d), q(a * r * 1.25, h + r * 0.4, d), q(a * r + 0.07, h, d)], [0.42, 0.4, 0.37]); } } };

  // ---------- Grabtürme ----------
  const FACH = 6 * NISCHE.h, auf = (r, y) => r * (1 - 0.028 * Math.floor(Math.max(0, y - 4) / FACH));   // Halbmesser auf Höhe y: jedes Stockwerk springt etwas zurück
  const turm = ([x, z, r, h, krone], { seg = 30, fest = true, ton = zw(0.45, 0.54) } = {}) => {
    const n = Math.round(2 * Math.PI * r / NISCHE.b), fein = seg > 12, voll = seg > 24;   // fein = nah genug für Schmuck, voll = an der Flugbahn
    dreh(S.mauer, x, z, [[r * 1.34, 0], [r * 1.34, 1.1], [r * 1.24, 1.1], [r * 1.24, 2.4], [r * 1.12, 2.4], [r * 1.1, 4], [r, 4]], seg, { ton: ton * 0.92 });
    let y = 4, q = r; while (y < h - 6) { const o = Math.min(h, y + FACH); dreh(S.nischen, x, z, [[q, y, ton * (0.84 + 0.2 * Math.min(1, y / 70))], [q, o, ton * (0.84 + 0.2 * Math.min(1, o / 70))]], seg, { raster: n, y0: y });
      const q1 = r * (1 - 0.028 * Math.round((o - 4) / FACH)); if (o < h) dreh(S.glatt, x, z, voll ? [[q, o - 1.1], [q + 0.34, o - 0.6], [q + 0.85, o - 0.25], [q + 0.85, o + 0.22], [q1, o + 0.5]] : [[q, o - 1], [q + 0.8, o - 0.1], [q1, o + 0.4]], seg, { ton: ton * 1.08 }); y = o; q = q1; }
    if (fein) for (let k = 0; k < 8; k++) { const w = k / 8 * 6.283, c = Math.cos(w), s = Math.sin(w); for (let e = 4; e < h - 2; e += FACH) { const o = Math.min(h, e + FACH) - 0.9, d = auf(r, e + 1); B.kiste(S.glatt, x + c * d, z + s * d, 0.8, 0.9, e, o, { dreh: -w, fase: voll ? 0.12 : 0, ohne: '-x-y', ton: [ton * 1.02, ton * 1.02, ton] }); } }
    // Krone
    if (krone === 1) { dreh(S.glatt, x, z, [[q, h - 0.8], [q + 1, h - 0.2], [q + 1, h + 0.5], [q * 0.72, h + 0.5]], seg, { ton: ton * 1.05 }); if (fein) { for (let k = 0; k < 10; k++) { const w = k / 10 * 6.283; B.kiste(S.glatt, x + Math.cos(w) * q * 0.7, z + Math.sin(w) * q * 0.7, 0.8, 0.8, h + 0.5, h + 6, { dreh: -w, fase: 0.1, ton: [ton, ton, ton] }); } dreh(S.fenster, x, z, [[q * 0.42, h + 0.5], [q * 0.42, h + 5.6]], 12); lichter.schein(V(x, h + 3.4, z), 13, PALETTE.lampe[0], 0.7); }
      dreh(S.dach, x, z, [[q * 0.9, h + 5.8], [q * 0.92, h + 6.5], [q * 0.8, h + 9.4], [q * 0.58, h + 12.4], [q * 0.28, h + 14.6], [0.4, h + 15.6], [0.3, h + 19], [0.02, h + 21]], seg, { ton: 0.46 }); }
    else if (krone === 2) { dreh(S.glatt, x, z, [[q, h - 1], [q + 0.9, h - 0.3], [q + 0.9, h + 0.3]], seg, { ton: ton * 1.05 }); dreh(S.dach, x, z, [[q + 1.1, h + 0.2], [q * 0.62, h + 9], [q * 0.3, h + 21], [0.06, h + 34]], seg, { ton: 0.45 }); }
    else { const zack = 14, a0 = zw(0, 6); for (let k = 0; k < zack; k++) { const w0 = k / zack * 6.283, w1 = (k + 1) / zack * 6.283, o = h + 1 + 7 * Math.max(0, Math.sin(w0 * 1.5 + a0)) * zw(0.6, 1); dreh(S.mauer, x, z, [[q, h - 0.6], [q, o]], 2, { ton, von: w0, bis: w1 }); dreh(S.mauer, x, z, [[q - 0.9, o], [q - 0.9, h - 2]], 2, { ton: ton * 0.7, von: w0, bis: w1 }); dreh(S.glatt, x, z, [[q, o], [q - 0.9, o]], 2, { ton: ton * 1.1, von: w0, bis: w1 }); }
      dreh(S.nacht, x, z, [[q - 0.9, h - 2], [0, h - 2]], 12);
      // ein toter Baum treibt aus der Krone, seine Wurzeln laufen am Turm hinunter
      if (fein) { const p = ast(V(x, h - 3, z), V(Math.cos(a0), 0, Math.sin(a0)), 7, 2.1, 2.6)[4]; for (let k = 0; k < 6; k++) { const w = a0 + k * 1.05 + zw(-0.3, 0.3), e = ast(V(p.x, p.y - zw(0, 7), p.z), V(Math.cos(w), 0, Math.sin(w)), zw(9, 16), zw(0.6, 1), zw(0.2, 0.9)); ast(e[2], V(Math.cos(w + 0.8), 0, Math.sin(w + 0.8)), zw(5, 8), 0.4, zw(0.2, 1)); if (rnd() < 0.5) ballen(e[4].x, e[4].y, e[4].z, zw(2.5, 4.5), 0.34); }
        for (let k = 0; k < 5; k++) { const w = zw(0, 6.283), l = zw(18, 52), pt = []; for (let i = 0; i <= 9; i++) { const u = i / 9, yy = h + 1.5 - l * u, a = w + Math.sin(u * 5 + k) * 0.28; pt.push(V(x + Math.cos(a) * (auf(r, yy) + 0.35 + (u < 0.05 ? -1 : 0)), yy, z + Math.sin(a) * (auf(r, yy) + 0.35))); } B.rohr(S.dunkel, pt, zw(0.35, 0.75), { seiten: 5, ton: [0.44, 0.43, 0.44] }); } } }
    if (fest) { festeSaeule(welt, V(x, h / 2, z), h / 2, r * 0.97); festeSaeule(welt, V(x, 2, z), 2, r * 1.3); staemme.push({ x, z, r, h: h - 2 }); }
  };
  TUERME.forEach(t => turm(t));
  // Weitere Türme: frei bleiben Platz, Westhof, Domweg und die Schneise der Unterstadt
  const alle = TUERME.map(t => [...t]), weg = [[ORTE.ankunft.p.x, ORTE.ankunft.p.z], [84, 190], [28, 196], [-8, 172], [0, 120]];
  const amWeg = (x, z, f) => weg.some((a, i) => { const b = weg[i + 1]; if (!b) return false; const dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u) < f; });
  const besetzt = (x, z, r, ab) => Math.hypot(x, z) < 86 || Math.hypot(x - ORTE.west.x, z - ORTE.west.z) < 44 + r || (Math.abs(x) < 46 && z < -70) || amWeg(x, z, r + 13) || alle.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + r + ab);
  for (let v = 0; v < 5000 && alle.length < 58; v++) { const w = zw(0, 6.283), d = 86 + 152 * Math.sqrt(rnd()), x = Math.sin(w) * d, z = Math.cos(w) * d, r = zw(6.2, 9.2); if (besetzt(x, z, r, 20)) continue; const t = [x, z, r, zw(104, 156), Math.floor(rnd() * 3)]; alle.push(t); turm(t, { seg: 22 }); }
  // dahinter nur Umrisse im Rauch, zwischen den Türmen die Stämme des Waldes, der die Stadt umschließt
  for (let i = 0; i < 64; i++) { const w = i / 64 * 6.283 + zw(-0.03, 0.03), d = zw(262, 390); if (Math.abs(Math.sin(w) * d) < 40 && Math.cos(w) < 0) continue; turm([Math.sin(w) * d, Math.cos(w) * d, zw(7, 10), zw(90, 180), 1 + Math.floor(rnd() * 2)], { seg: 9, fest: false, ton: 0.44 }); }
  for (let i = 0; i < 60; i++) { const w = i / 60 * 6.283 + zw(-0.04, 0.04), d = zw(300, 430); stamm(Math.sin(w) * d, Math.cos(w) * d, zw(4.5, 7) * M, { seg: 9, stufen: [0, 4, 14, 1e9], fest: false, ton: 0.4 }); }

  // ---------- Boden ----------
  festerBoden(welt, 0);
  { const R = [0, 8, 16, 26, 38, 52, 66, 82, 100, 124, 152, 188, 240, 320, 450, 1700], N = 40, pos = [], nor = [], tn = [], uv = [], idx = [];
    R.forEach((d, j) => { for (let i = 0; i <= N; i++) { const w = (i % N) / N * 6.283, x = Math.sin(w) * d, z = Math.cos(w) * d, k = 0.42 + 0.05 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06); pos.push(x, 0, z); nor.push(0, 1, 0); tn.push(k, k, k, 0); uv.push(0, 0); } });
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    H.dazu(S.boden, 0, 0, { pos, nor, ton: tn, uv, idx }); }

  // ---------- Terrassen: runde Umgänge aus Stein auf Kragsteinen ----------
  const umgang = (i, y, breit, offen = [], lampen = []) => {
    const [x, z, r] = TUERME[i], ri = r * 0.9, ra = r + breit, n = Math.round(ra * 1.6), frei = w => offen.some(o => Math.abs(Math.atan2(Math.sin(w - o), Math.cos(w - o))) < 4.6 / ra);
    dreh(S.glatt, x, z, [[ri, y - 1.5], [ra - 1.6, y - 1.2], [ra - 0.5, y - 0.8], [ra, y - 0.7], [ra, y - 0.12], [ra - 0.12, y]], 44, { ton: 0.5 }); dreh(S.boden, x, z, [[ra - 0.12, y], [ri, y]], 44, { ton: 0.5 });
    for (let k = 0; k < 18; k++) { const w = k / 18 * 6.283, c = Math.cos(w), s = Math.sin(w), m = new T.Matrix4().makeRotationY(-w).setPosition(x, 0, z), P = (a, h, b) => [a, h, b]; for (const f of [-0.45, 0.45]) { const p = [P(ri, y - 6.5, f), P(ra - 1.7, y - 1.2, f), P(ri, y - 1.2, f)]; B.flaeche(S.glatt, f > 0 ? p : p.reverse(), [0.42, 0.42, 0.42], 0, m); } B.flaeche(S.glatt, [P(ri, y - 6.5, -0.45), P(ra - 1.7, y - 1.2, -0.45), P(ra - 1.7, y - 1.2, 0.45), P(ri, y - 6.5, 0.45)], [0.38, 0.38, 0.38], 0, m); }
    for (let k = 0; k < n; k++) { const a = k / n * 6.283, b = (k + 1) / n * 6.283, d = ra - 0.5; if (frei(a) || frei(b)) continue; B.rund(S.glatt, x + Math.cos(a) * d, z + Math.sin(a) * d, 0.17, 0.13, y, y + 0.95, { seiten: 6, deckel: false }); B.balken(S.glatt, V(x + Math.cos(a) * d, y + 1.05, z + Math.sin(a) * d), V(x + Math.cos(b) * d, y + 1.05, z + Math.sin(b) * d), 0.42, 0.24, { ton: [0.54, 0.54, 0.53] }); }
    for (const o of offen) for (const f of [-1, 1]) { const w = o + f * 5.4 / ra, X = x + Math.cos(w) * (ra - 0.6), Z = z + Math.sin(w) * (ra - 0.6); B.kiste(S.glatt, X, Z, 1, 1, y, y + 1.7, { dreh: -w, fase: 0.1 }); B.turm(S.kerze, X, Z, vieleck(6, 0.2), [[1, y + 1.7], [1.2, y + 1.95], [0.1, y + 2.6]], {}); lichter.laterne(V(X, y + 2.2, Z), 9, 1.5); }
    for (const w of lampen) { const X = x + Math.cos(w) * (ra - 1.2), Z = z + Math.sin(w) * (ra - 1.2); kerzen(V(X, y, Z), 7, 1.3, -Math.sin(w), Math.cos(w), 0.4); lichter.laterne(V(X, y + 0.8, Z), 8, 1.3); }
    festeSaeule(welt, V(x, y - 0.4, z), 0.4, ra); stege.push({ x, z, y, r: ra }); return ra;
  };
  const zu = (i, p) => Math.atan2(p.z - TUERME[i][1], p.x - TUERME[i][0]);
  umgang(6, STEG, 11, [-Math.PI / 2, Math.PI * 0.62], [0.2, 2.9, 4.0, 5.4]); umgang(7, STEG, 12, [zu(7, UEBUNG[0])], [0.4, 1.7, 4.4]);
  // Rednerpult der Kanzel: ein Steinsporn hinaus über den Platz
  { const [x, z] = TUERME[6]; for (const s of [-1, 1]) B.kiste(S.glatt, x + s * 5.2, z - 19.2, 1.6, 1.6, STEG - 3, STEG + 4.4, { fase: 0.2 }); for (const s of [-1, 1]) maske(lage(V(x + s * 5.2, STEG + 3.1, z - 20.1), Math.PI, 0.1), 0.95, 0.6, 0); }

  // ---------- Bogenbrücken zwischen den Türmen ----------
  const bruecke = (i, j, y, br = 4.2) => { const [x0, z0, r0] = alle[i], [x1, z1, r1] = alle[j], l0 = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l0, dz = (z1 - z0) / l0, l = l0 - r0 - r1 + 1.6, mx = x0 + dx * (r0 - 0.8 + l / 2), mz = z0 + dz * (r0 - 0.8 + l / 2), w = Math.atan2(-dz, dx), hoch = l * 0.3 + 3.4, W = l - 5;
    // Flachbogen: Vieleck-Zwickel zwischen Bogen und Fahrbahn
    const m = new T.Matrix4().makeRotationY(w).setPosition(mx, y - hoch, mz), n = 14, bo = a => { const u = a / (W / 2); return (hoch - 2.6) * Math.sqrt(Math.max(0, 1 - u * u)); }, F = (p, t = 0.48, k = 0) => B.flaeche(S.mauer, p, [t, t, t], k, m);
    for (let k = 0; k < n; k++) { const a = -W / 2 + W * k / n, b = -W / 2 + W * (k + 1) / n; for (const s of [1, -1]) { const p = [[a, bo(a), s * br / 2], [b, bo(b), s * br / 2], [b, hoch, s * br / 2], [a, hoch, s * br / 2]]; F(s > 0 ? p : p.reverse()); const q = [[a, bo(a) - 0.02, s * (br / 2 + 0.12)], [b, bo(b) - 0.02, s * (br / 2 + 0.12)], [b, bo(b) + 0.75, s * (br / 2 + 0.12)], [a, bo(a) + 0.75, s * (br / 2 + 0.12)]]; B.flaeche(S.glatt, s > 0 ? q : q.reverse(), k % 2 ? [0.52, 0.52, 0.52] : [0.57, 0.57, 0.56], 0.2, m); } F([[a, bo(a), -br / 2 - 0.12], [b, bo(b), -br / 2 - 0.12], [b, bo(b), br / 2 + 0.12], [a, bo(a), br / 2 + 0.12]], 0.36); }
    for (const s of [1, -1]) for (const f of [1, -1]) { const p = [[f * W / 2, 0, s * br / 2], [f * l / 2, 0, s * br / 2], [f * l / 2, hoch, s * br / 2], [f * W / 2, hoch, s * br / 2]]; F(s * f > 0 ? p : p.reverse()); }
    B.quader(S.boden, new T.Matrix4().makeRotationY(w).setPosition(mx, y - 0.1, mz), l / 2, 0.12, br / 2 + 0.25, { fase: 0.04, ohne: '-y' }); for (const s of [1, -1]) B.quader(S.glatt, new T.Matrix4().makeRotationY(w).multiply(new T.Matrix4().makeTranslation(0, 0, s * br / 2)).premultiply(new T.Matrix4().makeTranslation(mx, y + 0.45, mz)), l / 2, 0.5, 0.22, { fase: 0.08 });
    const dq = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), w); festerQuader(welt, V(mx, y - 1.2, mz), V(l / 2, 1.2, br / 2), dq);
    for (const f of [-0.28, 0.28]) lichter.laterne(V(mx + dx * l * f, y + 1.3, mz + dz * l * f), 8, 1.2);
    for (let k = 0, m = Math.round(l / 7); k < m; k++) { const f = (k + 0.5) / m - 0.5, s = k % 2 ? 1 : -1; graus.sack(V(mx + dx * l * f - dz * s * br * 0.36, y - 1.4, mz + dz * l * f + dx * s * br * 0.36), zw(2.4, 5) + hoch * (1 - Math.min(1, Math.abs(f) * 2.4)) * 0.4, zw(2.3, 3.2)); }
  };
  for (const [i, j, y] of [[1, 0, 25], [4, 5, 27], [11, 7, 24], [13, 12, 60], [14, 13, 26], [9, 8, 70], [15, 9, 28], [16, 10, 58], [2, 1, 62], [3, 4, 58]]) bruecke(i, j, y);

  // ---------- Grufthäuser an den Straßen ----------
  const gruft = (x, z, gier, b, t, h) => { const m = new T.Matrix4().makeRotationY(gier).setPosition(x, 0, z), P = (a, c, d) => V(a, c, d).applyMatrix4(m), F = (st, p, ton, k = 0) => B.flaeche(st, p, [ton, ton, ton], k, m), to = zw(0.4, 0.52), g = h + b * 0.95, o = 0.5, T2 = t / 2;
    B.quader(S.mauer, new T.Matrix4().makeRotationY(gier).setPosition(x, h / 2, z), b / 2, h / 2, T2, { fase: 0.05, ton: [to, to, to] }); for (const s of [-1, 1]) for (const f of [-1, 1]) B.kiste(S.glatt, P(s * b / 2, 0, f * T2).x, P(s * b / 2, 0, f * T2).z, 0.8, 0.8, 0, h + 0.6, { dreh: gier, fase: 0.1, ton: [to * 1.08, to * 1.08, to * 1.06] });
    for (const f of [-1, 1]) { const p = [[-b / 2, h, f * T2], [b / 2, h, f * T2], [0, g, f * T2]]; F(S.mauer, f > 0 ? p : p.reverse(), to); }
    for (const s of [-1, 1]) { const p = [[s * (b / 2 + o), h - 0.7, T2 + o], [s * (b / 2 + o), h - 0.7, -T2 - o], [0, g + 0.25, -T2 - o], [0, g + 0.25, T2 + o]]; F(S.dach, s > 0 ? p : p.reverse(), zw(0.42, 0.52)); const q = [[s * (b / 2 + o), h - 1, T2 + o], [0, g - 0.1, T2 + o], [0, g + 0.25, T2 + o], [s * (b / 2 + o), h - 0.7, T2 + o]]; F(S.glatt, s > 0 ? q.reverse() : q, to * 1.1); }
    // Tür: dunkler Bogen, darin Kerzenlicht
    const W = b * 0.19, K = h * 0.5, v = T2 + 0.04, bg = r => { const p = [[-r, 0, v], [r, 0, v]]; for (let k = 0; k <= 8; k++) p.push([Math.cos(k / 8 * Math.PI) * r, K + Math.sin(k / 8 * Math.PI) * r, v]); return p; }; F(S.glatt, bg(W + 0.35), to * 1.15); for (const e of [[S.nacht, W, 0.5, 0.05], [S.fenster, W * 0.55, 0.5, 0.1]]) B.flaeche(e[0], bg(e[1]).map(q => [q[0], q[0] === e[1] || q[1] ? q[1] * (e[1] / W) : 0, q[2] + e[3]]), [0.5, 0.5, 0.5], 0, m);
    if (rnd() < 0.5) lichter.laterne(P(0, 1.6, T2 + 1.2), 8, 1.2); kerzen(P(0, 0, T2 + 1.1), 4, b * 0.4, Math.cos(gier), -Math.sin(gier), 0.4);
    festerQuader(welt, V(x, h / 2 + b * 0.2, z), V(b / 2, h / 2 + b * 0.2, T2), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), gier)); };
  { const H_ = []; for (let v = 0; v < 6000 && H_.length < 84; v++) { const w = zw(0, 6.283), d = 84 + 150 * Math.sqrt(rnd()), x = Math.sin(w) * d, z = Math.cos(w) * d, b = zw(6, 10), t = zw(8, 13), r = Math.hypot(b, t) / 2;
      if (Math.hypot(x - ORTE.west.x, z - ORTE.west.z) < 46 + r || (Math.abs(x) < 34 && z < -60) || alle.some(([a, c, q]) => Math.hypot(a - x, c - z) < q * 1.34 + r + 1.5) || H_.some(([a, c, q]) => Math.hypot(a - x, c - z) < q + r + 2.4)) continue;
      const gier = Math.round((Math.atan2(-x, -z) + zw(-0.2, 0.2)) / 0.3927) * 0.3927; H_.push([x, z, r]); gruft(x, z, gier, b, t, zw(5, 11)); } }

  // ---------- Särge auf Konsolen ----------
  // Der Deckel ist ein eigenes Netz (kampf.js schlägt ihn auf), der Kasten bleibt stehen. In dreien davon klopft es
  const kasten = (bau, st, m, l, b, h, ton, deckel, innen = 0.1) => { const u = [[-l / 2, b * 0.3], [-l * 0.22, b / 2], [l / 2, b * 0.33], [l / 2, -b * 0.33], [-l * 0.22, -b / 2], [-l / 2, -b * 0.3]].reverse(), n = u.length, y0 = deckel ? 0 : 0, G = (st, p, t, k = 0) => bau.flaeche(st, p, [t, t, t], k, m), R = (f, y) => u.map(([a, c]) => [a * f, y, c * f]);
    const lo = R(1, y0), hi = R(deckel ? 1 : 1.03, h); for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; G(st, [lo[k], lo[k2], hi[k2], hi[k]].reverse(), ton * (0.9 + 0.1 * (k % 2))); }
    if (deckel) { const f = 0.62, o = R(f, h * 2); for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; G(st, [hi[k], hi[k2], o[k2], o[k]].reverse(), ton * 1.05, 0.12); } G(st, [...o].reverse(), ton * 1.12); }
    else { const i0 = R(0.88, h), i1 = R(0.84, innen); for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; G(st, [hi[k], hi[k2], i0[k2], i0[k]].reverse(), ton * 1.15, 0.3); G(st, [i0[k], i0[k2], i1[k2], i1[k]].reverse(), ton * 0.55); } G(S.tuch, [...i1].reverse(), 0.4); } };
  const konsole = (i, w, y, offen) => { const [x, z, r] = alle[i], q = auf(r, y), c = Math.cos(w), s = Math.sin(w), gier = Math.atan2(c, s), m = new T.Matrix4().makeRotationY(gier).setPosition(x + c * (q + 1.9), y, z + s * (q + 1.9)), P = (a, h, d) => V(a, h, d).applyMatrix4(m);
    B.quader(S.glatt, m.clone().multiply(new T.Matrix4().makeTranslation(0, -0.45, 0)), 3.1, 0.45, 2.6, { fase: 0.14, ohne: '', ton: [0.54, 0.54, 0.53] }); for (const a of [-2, 0, 2]) B.balken(S.glatt, P(a, -0.8, 1.7), P(a, -5.4, -2.2), 0.7, 0.9, { ton: [0.44, 0.44, 0.44] });
    festerQuader(welt, P(0, -0.45, 0), V(3.1, 0.45, 2.6), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), gier));
    for (const a of [-2.7, 2.7]) kerzen(P(a, 0, 0.6), 4, 0.3, Math.cos(gier), -Math.sin(gier), 1.4); lichter.laterne(P(-2.7, 1.1, 0.8), 9, 1.1); maske(lage(P(0, 5.4, -2.15), gier, 0.1), 1.25, 0.6, 1); return { m, gier, P }; };
  const sargM = (k, y) => k.m.clone().multiply(new T.Matrix4().makeTranslation(0, y, 0.5)).multiply(new T.Matrix4().makeScale(1.45, 1.45, 1.45));
  const uebung = SAERGE.map(([i, w], n) => { const k = konsole(i, w, SARGHOEHE), g = new T.Group(), b = new Bau({ feld: 1e6 }), m = sargM(k, 0.02), mitte = V(0, 0.52, 0).applyMatrix4(m); for (const a of [-1, 1]) B.kiste(S.holz, k.P(a, 0, 0.5).x, k.P(a, 0, 0.5).z, 0.3, 1.2, SARGHOEHE, SARGHOEHE + 0.1, { dreh: k.gier }); kasten(B, S.sarg, m, 2.3, 0.86, 0.5, 0.47, false, 0.22);
    kasten(b, S.sarg, new T.Matrix4().makeScale(1.45, 1.45, 1.45), 2.4, 0.94, 0.13, 0.52, true); for (const a of [-0.55, 0.62]) b.kiste(S.eisen, a * 1.45, 0, 0.12, 1.5, 0, 0.3, { fase: 0.02 }); b.backen(g); g.traverse(q => { q.matrixAutoUpdate = q === g; q.castShadow = false; }); g.position.copy(mitte); g.rotation.y = k.gier; szene.add(g);
    return { p: mitte.clone().add(V(0, 0.35, 0)), netz: g, gier: k.gier, liegt: V(0, 0.23, 0).applyMatrix4(m), nr: n, vorn: k.P(0, 1, 2.6) }; });
  // stumme Särge überall in der Stadt: auf Konsolen und an Ketten auf dem Weg nach oben
  const zuSarg = (m, t = 0.46) => { kasten(B, S.sarg, m, 2.3, 0.86, 0.5, t, false); kasten(B, S.sarg, m.clone().multiply(new T.Matrix4().makeTranslation(0, 0.5, 0)), 2.4, 0.94, 0.13, t * 1.08, true); };
  { let n = 0; alle.forEach(([x, z, r, h], i) => { if (i < 6 || SAERGE.some(q => q[0] === i) || n > 15) return; const w = zw(0, 6.283), y = zw(26, 62); n++; zuSarg(sargM(konsole(i, w, y), 0.02)); });
    // Kräne: Balken aus der Wand, Kette, daran ein Sarg
    for (let k = 0; k < 20; k++) { const i = 7 + Math.floor(rnd() * (alle.length - 7)), [x, z, r, h] = alle[i], w = zw(0, 6.283), y = zw(58, 96), q = auf(r, y), c = Math.cos(w), s = Math.sin(w), l = zw(8, 26), X = x + c * (q + 4.6), Z = z + s * (q + 4.6); if (amWeg(X, Z, 9)) continue;
      B.balken(S.holz, V(x + c * (q - 0.5), y, z + s * (q - 0.5)), V(x + c * (q + 5.4), y + 0.6, z + s * (q + 5.4)), 0.5); B.balken(S.holz, V(x + c * (q - 0.2), y - 4, z + s * (q - 0.2)), V(x + c * (q + 3.4), y + 0.3, z + s * (q + 3.4)), 0.34); if (k % 2) { for (const [d, f] of [[-1.3, 0.7], [0, 1], [1.4, 0.55]]) graus.sack(V(X - s * d, y + 0.3, Z + c * d), l * f, zw(2.4, 3.2)); continue; } for (const d of [-0.9, 0.9]) B.balken(S.eisen, V(X, y + 0.4, Z), V(X - s * d, y - l + 1.2, Z + c * d), 0.09); zuSarg(new T.Matrix4().makeRotationY(-w + Math.PI / 2 + zw(-0.2, 0.2)).setPosition(X, y - l, Z).multiply(new T.Matrix4().makeScale(1.45, 1.45, 1.45)), 0.42); } }

  // ---------- Der Dom: eine Fassade um den hohlen Baum ----------
  { const z0 = -128; stamm(0, z0 - 34, 25, { seg: 44, loch: Math.PI / 2, fest: true, ton: 0.46, naht: 0.7 });
    for (const s of [-1, 1]) { turm([s * 31, z0 + 2, 8.6, 104, 2], { ton: 0.5 }); alle.push([s * 31, z0 + 2, 8.6]); }
    const F = (st, p, t = 0.48, k = 0) => B.flaeche(st, p, [t, t, t], k), bogen = (r, k, z, o = 1.55) => { const p = []; for (let i = 0; i <= 12; i++) { const u = i / 12, x = r * (1 - 2 * u), a = 1 - Math.abs(1 - 2 * u); p.push([x, k + r * o * Math.sin(Math.acos(1 - a)) , z]); } return p; };
    // Wand mit Giebel, darin gestaffelte Spitzbögen, innen Schwärze und Licht
    const oben = x => 84 - 32 * Math.abs(x) / 25, TOR = 13.5, rahmen = bogen(TOR, 15, z0); for (const s of [-1, 1]) { const p = [[s * TOR, 0, z0], [s * 25, 0, z0], [s * 25, 52, z0], [s * TOR, oben(TOR), z0]]; F(S.mauer, s > 0 ? p : p.reverse()); }
    for (let i = 0; i < 12; i++) { const a = rahmen[i], b = rahmen[i + 1]; F(S.mauer, [a, [a[0], oben(a[0]), z0], [b[0], oben(b[0]), z0], b]); }
     F(S.mauer, [[-25, 52, z0], [0, 84, z0], [0, 84, z0 - 6], [-25, 52, z0 - 6]].reverse(), 0.55); F(S.mauer, [[25, 52, z0], [25, 52, z0 - 6], [0, 84, z0 - 6], [0, 84, z0]].reverse(), 0.55);
    // Gestaffelter Bogen, jeder Absatz springt zurück; dahinter kein Kirchenschiff, sondern der Schlund des Baums
    for (let k = 0; k < 4; k++) { const r0 = TOR - k * 1.5, r1 = r0 - 1.5, z = z0 + 0.1 - k * 0.9, a = [[r0, 0, z], ...bogen(r0, 15, z), [-r0, 0, z]], b = [[r1, 0, z], ...bogen(r1, 15, z), [-r1, 0, z]], c = b.map(q => [q[0], q[1], z - 0.9]); for (let i = 0; i < a.length - 1; i++) { F(k % 2 ? S.mauer : S.glatt, [a[i], a[i + 1], b[i + 1], b[i]], k % 2 ? 0.36 : 0.56); F(S.glatt, [b[i], b[i + 1], c[i + 1], c[i]], 0.4); } }
    graus.schlund((a, y, b) => V(b, 1 + y, z0 - 2.6 + a), { h: 27, w: 7.4, tief: 11, vor: 1.4, rippen: 7, dick: 2.2 }); for (const q of [-9.6, 9.6]) lichter.laterne(V(q, 6.2, z0 + 3.4), 15, 3.2); for (const [a, h] of [[-2.6, 6], [2.9, 8], [0.4, 11]]) graus.sack(V(a, 23, z0 - 4), h, 3.2);
    // Adern des Baums wachsen aus dem Tor die Fassade hinauf und über die Stufen auf den Platz
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const p = [], y0 = 7 + k * 4.4, e = 17 + k * 7; for (let i = 0; i <= 10; i++) { const u = i / 10, q = s * (7.2 + (13 + k * 1.4) * u + Math.sin(u * 9 + k) * 0.7), y = y0 + e * u * (0.35 + 0.65 * u) + Math.sin(u * 13 + k * 2) * 0.7; p.push(V(q, Math.min(y, oben(q) - 1.5), z0 + (u < 0.08 ? -1 : 0.5))); } graus.strang(S.fleisch, p, u => (0.62 - 0.05 * k) * (1 - 0.8 * u) * (1 + 0.2 * Math.sin(u * 30)), 6, u => 0.36 - 0.06 * u); }
    for (let k = 0; k < 7; k++) { const w = Math.PI / 2 + (k - 3) * 0.3; graus.ranke((k - 3) * 4, z0 + 14, w, zw(16, 34), zw(0.5, 0.95)); }
    for (const s of [-1, 1]) for (const [a, h, b] of [[16.4, 46, 1.7], [23.6, 50, 1.9]]) { B.kiste(S.glatt, s * a, z0 + 0.9, b, 2.4, 0, h, { fase: 0.2, ton: [0.52, 0.52, 0.51] }); B.turm(S.glatt, s * a, z0 + 0.9, vieleck(4, b * 0.9), [[1, h], [0.02, h + 8]], {}); }
    maske(lage(V(0, 47, z0 + 0.6), 0, 0.06), 9.2, 0.62); for (const [a, h, r] of [[-13.4, 36, 2.5], [13.4, 36, 2.5], [-20, 45, 2], [20, 45, 2]]) maske(lage(V(a, h, z0 + 0.4), 0, 0.05), r, 0.56, 0);
    for (let k = 1; k < 9; k++) for (const s of [-1, 1]) { const x = s * 25 * (1 - k / 9), y = 52 + 32 * k / 9; B.kiste(S.glatt, x, z0 + 0.5, 0.7, 1.6, y - 3, y + 2.6, { fase: 0.1 }); }
    for (let k = 0; k < 9; k++) { const w = 26 - k * 0.9; B.kiste(S.boden, 0, z0 + 11 - k * 1.1, w * 2, 3.2 + (8 - k) * 0, k * 0.42, (k + 1) * 0.42, { fase: 0.05 }); } festerQuader(welt, V(0, 40, z0 - 4), V(25, 42, 4)); festerQuader(welt, V(0, 1, z0 + 5), V(24, 1, 5));
    // Wurzeln greifen über die Türme und halten den Bau
    for (const s of [-1, 1]) for (const [a, h, l] of [[30, 76, 4], [40, 52, 14], [48, 30, 26]]) { const p = []; for (let i = 0; i <= 12; i++) { const u = i / 12; p.push(V(s * (16 + (a - 16) * u + Math.sin(u * 7 + a) * 1.6), h * (1 - u * u) + Math.sin(u * 3.1) * 8, z0 - 26 + (26 + l) * u)); } B.rohr(S.dunkel, p, 2.6 - Math.abs(a - 38) * 0.03, { seiten: 8, ton: [0.46, 0.45, 0.46] }); }
    for (const s of [-1, 1]) bahn(V(s * 20, 41, z0 + 2.4), 0, 4.2, 26); for (let k = -11; k <= 11; k++) if (Math.abs(k) > 3) kerzen(V(k * 2, 3.8, z0 + 2.5), 3, 0.9, 1, 0, 0.8); }
  for (let v = 0, n = 0; v < 400 && n < 9; v++) { const [x, z, r, h] = alle[17 + Math.floor(rnd() * 36)] || []; if (!h) continue; const w = Math.atan2(-z, -x) + zw(-0.5, 0.5), y = zw(64, 92), q = auf(r, y) + 0.9; bahn(V(x + Math.cos(w) * q, y, z + Math.sin(w) * q), Math.atan2(Math.cos(w), Math.sin(w)), 5, zw(20, 30)); n++; }
  for (const [i, w, y, l] of [[6, -Math.PI / 2, 96, 32], [0, -2.4, 88, 28], [5, -0.74, 88, 28], [1, Math.PI, 84, 26], [4, 0, 84, 26], [9, -Math.PI / 2 + 0.5, 92, 26], [13, Math.PI / 2, 94, 28], [15, -1.2, 90, 26]]) { const [x, z, r] = TUERME[i], q = auf(r, y) + 0.9; bahn(V(x + Math.cos(w) * q, y, z + Math.sin(w) * q), Math.atan2(Math.cos(w), Math.sin(w)), 5.4, l); }

  // ---------- Platz: Steinkreis, Kerzenreihen, Westhof mit zwei Bahren ----------
  dreh(S.glatt, 0, -10, [[31, 0.02], [31, 0.1], [29.6, 0.1], [29.6, 0.02]], 64, { ton: 0.6 }); dreh(S.glatt, 0, -10, [[48, 0.02], [48, 0.1], [47.2, 0.1], [47.2, 0.02]], 72, { ton: 0.56 });
  for (let k = 0; k < 28; k++) { const w = k / 28 * 6.283, x = Math.sin(w) * 52, z = -10 + Math.cos(w) * 52; if (staemme.some(b => Math.hypot(b.x - x, b.z - z) < b.r * 1.4 + 2)) continue; B.kiste(S.glatt, x, z, 1.5, 1.5, 0, 1.3, { dreh: w, fase: 0.15 }); kerzen(V(x, 1.3, z), 4, 0.4, 1, 0, 0.4); kerzen(V(x, 0, z), 5, 1.8, 1, 0, 1.6); if (k % 2) lichter.laterne(V(x, 2, z), 10, 1.6); }
  dreh(S.glatt, ORTE.west.x, ORTE.west.z, [[38, 0.02], [38, 0.1], [37, 0.1], [37, 0.02]], 64, { ton: 0.58 }); for (let k = 0; k < 20; k++) { const w = k / 20 * 6.283, x = ORTE.west.x + Math.sin(w) * 40, z = ORTE.west.z + Math.cos(w) * 40; B.kiste(S.glatt, x, z, 2.2, 1, 0, 2.6, { dreh: w, fase: 0.12, ton: [0.48, 0.48, 0.47] }); kerzen(V(x - Math.sin(w) * 1.4, 0, z - Math.cos(w) * 1.4), 4, 1.2, Math.cos(w), -Math.sin(w), 0.3); if (k % 3 === 0) lichter.laterne(V(x - Math.sin(w) * 1.6, 1.4, z - Math.cos(w) * 1.6), 10, 1.4); }
  // ---------- Schlachtplatz: Rinnen zum Baum, Knochen an den Rändern, Menschen an den Kränen ----------
  for (const [a, b, q] of [[[-26, 18], [-6, -112], 1.5], [[26, 18], [6, -112], 1.5], [[0, 34], [0, -112], 1.9], [[-58, 4], [-9, -56], 1.2], [[58, 4], [9, -56], 1.2]]) graus.rinnsal(V(a[0], 0, a[1]), V(b[0], 0, b[1]), q);
  graus.flecken.push([0, 0, -10, 9, { art: 1 }], [-7, 0, -4, 5, {}], [8, 0, -16, 5.5, {}], [0, 0, -112, 11, { art: 1 }]);
  { const frei = (x, z, a = 1.6) => !staemme.some(b => Math.hypot(b.x - x, b.z - z) < b.r * 1.4 + a);
    for (let k = 0; k < 13; k++) { const w = k / 13 * 6.283 + 0.2, d = zw(56, 64), x = Math.sin(w) * d, z = -10 + Math.cos(w) * d; if (frei(x, z, 3) && !(Math.abs(x) < 16 && z < -40)) graus.reste(x, z, zw(2.4, 4), 15); }
    for (let k = 0; k < 9; k++) { const w = zw(0, 6.283), d = zw(20, 46), x = Math.sin(w) * d, z = -10 + Math.cos(w) * d; if (frei(x, z)) graus.reste(x, z, zw(0.9, 1.5), 4); }
    for (let k = 0; k < 9; k++) { const w = k / 9 * 6.283, d = zw(30, 35), x = ORTE.west.x + Math.sin(w) * d, z = ORTE.west.z + Math.cos(w) * d; if (frei(x, z, 3)) graus.reste(x, z, zw(2.2, 3.4), 13); }
    for (const s of [-1, 1]) graus.reste(s * 16, -106, 4.6, 24); }
  // Auf der Kanzel wird gepredigt und geschlachtet: eine Lache, von der es über den Rand läuft
  graus.flecken.push([0, STEG, 93, 2.6, { art: 1 }], [2.4, STEG, 97, 1.3, {}], [-1.6, STEG, 90.6, 1.4, { art: 1, streck: 2.4, w: 0 }]); graus.tropfen.push([V(0.6, STEG - 1.4, 89.8), 0.5, 0.06]);
  // Schnüre mit Lämpchen über der Unterstadt
  for (const [i, j, y] of [[8, 13, 60], [9, 14, 58], [14, 10, 56], [6, 0, 50], [6, 5, 50], [11, 12, 62], [15, 10, 60]]) { const p = TUERME[i], q = TUERME[j], l0 = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l0, dz = (q[1] - p[1]) / l0, l = l0 - p[2] - q[2], pt = []; for (let k = 0; k <= 16; k++) { const u = k / 16; pt.push(V(p[0] + dx * (p[2] + l * u), y - 6 * 4 * u * (1 - u) * 0.6, p[1] + dz * (p[2] + l * u))); if (k % 2) lichter.birne(V(pt[k].x, pt[k].y - 0.16, pt[k].z)); } B.rohr(S.seil, pt, 0.05, { seiten: 4 }); }

  graus.saeckeBauen(gruppe); B.backen(gruppe, { schatten: s => s !== S.kerze && s !== S.fenster && s !== S.strick });
  H.backen(gruppe, s => ![S.fenster, S.boden, S.knochen, S.haut].includes(s));
  lichter.bauen(gruppe);
  strahlenBauen(gruppe, [[-26, -32, 24], [16, 6, 34], [-54, 42, 20], [54, -54, 24], [6, -102, 28], [60, 190, 24], [10, 150, 20]]);
  staubBauen(gruppe);

  const kuppel = himmelBauen(szene);
  WELT.dunstOben.value = 34; WELT.dunstUnten.value = -24; WELT.weite.value = 275; WELT.nass.value = 0;
  WELT.tonSonne.value.set(1.0, 0.88, 0.72); WELT.tonSchatten.value.set(0.8, 0.77, 0.8);
  if (grafik) {
    grafik.tagLicht(SONNE, { mitte: V(0, 60, 40), feld: 225, weit: 420, zahlen: WELT.lampenZahl });
    grafik.kamera.far = 1800; grafik.kamera.near = 0.1; grafik.kamera.updateProjectionMatrix();
  }
  const bild = (dt, kamera, fuss) => { WELT.zeit.value += dt; kuppel.position.copy(kamera.position); lichter.bild(kamera, fuss); };
  return { gruppe, anker: [], staemme, bild, ORTE, STEG, uebung, stege, flecken: graus.flecken, tropfen: graus.tropfen, saecke: graus.saecke, leute: [[ORTE.ankunft.p.x + 1.6, STEG, ORTE.ankunft.p.z + 5.2, -1.2], [-4.4, STEG, 97.6, 2.6]], stadt: true };
}
