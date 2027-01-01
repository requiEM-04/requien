// Aeterna: das Innere des ersten Baums. Ein Schacht, so weit wie ein Dorf und so hoch wie der Nimmerhain, die Wände aus Holz und Fleisch. In der
// Mitte hängt das Herz, das alle Requien nährt, und es schlägt. Man kommt durch ein Astloch herein, kappt drei Adern und landet auf dem
// Altar der Vesper. Dort beginnt das Ende. Gleiche Schnittstelle wie wald.js, stadt.js und naht.js, Szenen: aeternaszenen.js.
import * as T from 'drei';
import { festerBoden, festeSaeule, festerQuader } from './physik.js?v=r0.7';
import { PALETTE } from './farben.js?v=r0.7';
import { SONNE, WELT, toon, glut } from './stoffe.js?v=r0.7';
import { Bau } from './baukasten.js?v=r0.7';
import { Lichter } from './lichter.js?v=r0.7';
import { himmelBauen } from './himmel.js?v=r0.7';
import { NAMEN } from './namen.js?v=r0.7';
import { Haufen, werkstatt } from './werkstatt.js?v=r0.7';
import { schrecken, schreckenStoffe } from './schrecken.js?v=r0.7';
import { Volk } from './volk.js?v=r0.7';
import { Schlauch } from './schlauch.js?v=r0.7';
import * as szenen from './aeternaszenen.js?v=r0.7';

export { Zweiseil as Seile } from './zweiseil.js?v=r0.7';
export { Kampf } from './kampf.js?v=r0.7';
export { KampfTouch as Finger } from './kampftouch.js?v=r0.7';

const V = (x, y, z) => new T.Vector3(x, y, z), M = 1.6;
export const NAME = NAMEN.aeterna, STIMMUNG = 'schacht';
export const STEG = 46;          // m: Höhe von Astloch und Altar
export const HERZ = V(0, 92, 0); // Mitte des Herzens
export const ORTE = {
  ankunft: { p: V(0, STEG + 0.12, 108), blick: 0 },
  altar: { p: V(0, STEG + 0.12, -98), blick: Math.PI },
  mitte: V(0, 0, 0), west: V(-30, 0, 14), ost: V(32, 0, -12),
};
export const START = ORTE.ankunft.p, START_BLICK = ORTE.ankunft.blick;
export const RAND = 240;

const R = 128, HW = 214, KUPPE = 52, LOCH = 50;      // Schacht: Halbmesser, Höhe der Wand, darüber die Kuppel mit dem offenen Bruch
// Wurzelsäulen, frei im Schacht: [x, z, r]. 0 bis 2 tragen die Adern
const SAEULEN = [[58, 46, 6.8], [-68, 14, 7], [54, -50, 6.6], [-46, -60, 6.6], [-42, 78, 6.6], [98, 2, 7.2], [-100, -34, 7], [30, 84, 5.6]];
const PFEILER = 13;                                   // Pfeiler, halb in der Wand
const ADERN = [[0, -2.36], [1, 0.2], [2, 2.45]];      // Säule und Richtung (Winkel), in der Reihenfolge des Flugs
const RISSE = [[1, 8, 62, 7.5], [3, 70, 74, 8.5], [5, 20, 48, 6.5], [8, 12, 70, 8], [10, 84, 66, 8], [11, 6, 44, 6], [2, 118, 60, 7]].map(([k, ...r]) => [(k + 1) / PFEILER * 6.2832, ...r]);   // [Winkel, unten, Höhe, halbe Breite]
// Die Haut der Wand weicht hinter jedem Riss zurück, sonst steckte die Wunde im Holz
const mulde = (w, y) => RISSE.reduce((s, [v, u, h, b]) => { const q = Math.atan2(Math.sin(w - v), Math.cos(w - v)) * R / (b * 1.15), t = (y - u - h * 0.55) / (h * 0.56), d = q * q + t * t; return s + (d < 1 ? 11 * Math.min(1, (1 - d) * 3) : 0); }, 0);
const wand = (w, y) => { const o = Math.max(0, (y - HW) / KUPPE); return (R + 3 * Math.sin(9 * w + y * 0.012) + 1.7 * Math.sin(23 * w - y * 0.02) + 2.6 * Math.sin(y * 0.045 + 3 * w) - 9 * Math.exp(-y / 8)) * (1 - o ** 1.7) + (LOCH + 4 * Math.sin(w * 7) + 3 * Math.sin(w * 17)) * o ** 1.7; };

export function gelaendeBauen(szene, welt, { grafik } = {}) {
  const gruppe = new T.Group(); szene.add(gruppe);
  SONNE.set(-0.2, 0.9, -0.38).normalize(); WELT.sonnenBild.value.set(-0.05, 0.97, -0.2).normalize();   // Licht kommt nur durch den Bruch in der Kuppel
  let saat = 4711; const rnd = () => (saat = (saat * 16807) % 2147483647) / 2147483647, zw = (a, b) => a + rnd() * (b - a);
  const H = new Haufen(150), B = new Bau({ feld: 150 }), lichter = new Lichter(), volk = new Volk();
  const S = { rinde: toon('rinde', { ton: true, muster: 'rinde' }), laub: toon('laub', { ton: true, muster: null }), dunkel: toon('rinde', { ton: true, muster: null }), holz: toon('holz', { ton: true }), eisen: toon('eisen', { ton: true, muster: null }), seil: toon('seil', { ton: true, muster: null }), fels: toon('stein2', { ton: true, muster: null }),
    boden: toon('erde', { ton: true, muster: 'erde' }), blut: toon('blut', { ton: true, muster: 'fleisch', beidseitig: true }), maske: toon('maske', { ton: true, muster: null, beidseitig: true }), banner: toon('banner', { ton: true, muster: null, beidseitig: true }), schnitt: toon('hell', { ton: true, muster: null, beidseitig: true }),
    kerze: glut(PALETTE.lampe[0], 1.5), fenster: glut(PALETTE.lampe[1], 1.02), wachs: toon('hell', { ton: true, muster: null }), schwach: glut(PALETTE.schwach[0], 1.25) };
  schreckenStoffe(S); for (const n of ['knochen', 'haut', 'strick', 'eisen', 'banner', 'schnitt', 'kerze', 'fenster', 'wachs', 'laub', 'boden', 'maske', 'fels']) S[n].weit = true;
  const staemme = [], stege = [], { stamm, ast, maske, lage, laterne, kerzen, bahn, strahlenBauen, staubBauen } = werkstatt({ H, B, S, lichter, rnd, zw, welt, staemme, M, HOEHE: HW }), graus = schrecken({ H, B, S, rnd, zw });
  const ton = t => [t, t, t], schlank = h => 1 - 0.0008 * h, umfang = (r, y) => r * (1 - 0.0008 * y);
  // Punkt an der Wand: a vor der Wand, y hoch, b quer
  const W = (w, a, y, b = 0) => { const v = w + b / R, d = wand(v, y) - a; return V(Math.sin(v) * d, y, Math.cos(v) * d); };

  // ---------- Schacht und Kuppel ----------
  { const NS = 216, ys = [0, 2, 5, 9, 15, 23, 31, 39, 47, 56, 65, 75, 85, 95, 106, 117, 128, 139, 150, 161, 172, 184, 198, HW, HW + 12, HW + 23, HW + 33, HW + 42, HW + KUPPE], teile = 12, je = NS / teile;
    for (let k = 0; k < teile; k++) { const pos = [], nor = [], tn = [], uv = [], idx = [], n = ys.length;
      for (const y of ys) for (let i = 0; i <= je; i++) { const w = (k * je + i) / NS * 6.2832, P = (v, h) => { const d = wand(v, h) + mulde(v, h); return V(Math.sin(v) * d, h, Math.cos(v) * d); }, p = P(w, y), a = P(w + 0.01, y).sub(P(w - 0.01, y)), b = P(w, y + 0.5).sub(P(w, y - 0.5)), q = b.cross(a).normalize(), tief = Math.sin(9 * w + y * 0.012) * 0.06 + Math.sin(23 * w - y * 0.02) * 0.04, t = (0.36 + 0.2 * Math.min(1, y / 190) - tief) * (y > HW ? 0.8 : 1); if (q.x * p.x + q.z * p.z > 0) q.negate(); pos.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); tn.push(t, t * 0.97, t * 0.98, 0.5); uv.push(w * R, y); }
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < je; i++) { const a = j * (je + 1) + i, b = a + je + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const m = (k + 0.5) / teile * 6.2832; H.dazu(S.rinde, Math.sin(m) * R, Math.cos(m) * R, { pos, nor, ton: tn, uv, idx }); }
    for (let k = 0; k < 40; k++) { const w = k / 40 * 6.283, d = R + 1.5; festerQuader(welt, V(Math.sin(w) * d, 130, Math.cos(w) * d), V(10.6, 130, 3), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), w)); }
    // Bruchkante oben: gesplittertes Holz gegen das Licht, Wurzeln hängen herein
    for (let k = 0; k < 34; k++) { const w = k / 34 * 6.283 + zw(-0.06, 0.06), d = wand(w, HW + KUPPE) + 3, s = Math.sin(w), c = Math.cos(w); ast(V(s * d, HW + KUPPE - 3, c * d), V(-s, 0, -c), zw(6, 20), zw(1.4, 3), zw(0.1, 0.9)); if (k % 2) graus.strang(S.dunkel, graus.bogen(V(s * d, HW + KUPPE - 2, c * d), V(s * (d - 16), HW + KUPPE - 6, c * (d - 16)), V(s * (d - zw(10, 26)), HW - zw(4, 60), c * (d - zw(10, 26))), 9), u => 0.9 * (1 - 0.85 * u), 5, () => 0.4); }
  }
  const pfw = Array.from({ length: PFEILER }, (_, k) => (k + 0.5) / PFEILER * 6.2832);
  for (const w of pfw) stamm(Math.sin(w) * (R - 4), Math.cos(w) * (R - 4), zw(7.6, 9.4), { hoehe: HW + 14, oben: schlank(HW), seg: 22, naht: 0.4, ton: zw(0.4, 0.5) });
  SAEULEN.forEach(([x, z, r], i) => { stamm(x, z, r, { hoehe: HW + 34, oben: schlank(HW), naht: 0.45, ton: 0.5 }); const w0 = zw(0, 6.3);
    for (let k = 0; k < 6; k++) { const w = w0 + k * 1.05 + zw(-0.3, 0.3), y = zw(66, 190), q = ast(V(x + Math.cos(w) * r * 0.6, y, z + Math.sin(w) * r * 0.6), V(Math.cos(w), 0, Math.sin(w)), zw(9, 18), zw(0.8, 1.5), zw(-0.2, 0.6)); if (k % 2 === 0) graus.sack(V(q[3].x, q[3].y - 0.4, q[3].z), zw(3, 18), zw(2.4, 3.2)); }
    for (let k = 0; k < 3; k++) { const w = w0 + k * 2.1; graus.ranke(x + Math.cos(w) * r * 1.2, z + Math.sin(w) * r * 1.2, w, zw(14, 30), zw(0.5, 1)); }
    // Fleisch zieht sich an der Säule hinauf
    { const w = w0 + 1, p = Array.from({ length: 15 }, (_, k) => { const u = k / 14, y = 2 + u * 190, v = w + Math.sin(u * 5) * 0.9 + u * 2.2, d = umfang(r, y) * 1.02; return V(x + Math.cos(v) * d, y, z + Math.sin(v) * d); }); graus.strang(S.fleisch, p, u => 1.15 * (1 - 0.6 * u) + 0.2 * Math.sin(u * 40), 7, u => 0.36 + 0.06 * Math.sin(u * 30)); } });

  // ---------- In der Wand: Risse mit Rippen, Gesichter der Alten, Adern, Eingewachsene ----------
  const frei = w => pfw.every(q => Math.abs(Math.atan2(Math.sin(q - w), Math.cos(q - w))) > 0.13);
  for (const [w, y, h, b] of RISSE) { graus.schlund((a, h_, q) => W(w, a, y + h_, q), { h, w: b, tief: 7, vor: 1.6, rippen: Math.round(h / 8), dick: 2.5 }); }
  for (const [k, y, r] of [[4, 74, 12], [9, 66, 13.5], [0, 128, 11], [7, 118, 14], [12, 96, 10], [6, 168, 12]]) { const w = (k + 1) / PFEILER * 6.2832, p = W(w, 1.2, y); maske(lage(p, w + Math.PI, 0.1, zw(-0.12, 0.12)), r, 0.42, 1, 1.3, 2, 1); graus.gewebe(S.blut, 3, 9, (u, v) => W(w, 0.8 + 0.4 * Math.sin(u * 9), y - r * 1.1 - v * zw(24, 25), (u - 0.5) * r * 0.5 * (1 - 0.7 * v)), () => 0.38); }
  for (let k = 0; k < 11; k++) { let w = zw(0, 6.283); const n = 18, s = zw(-1, 1), r = zw(1.4, 2.8); graus.strang(S.fleisch, Array.from({ length: n }, (_, i) => { const u = i / (n - 1), y = HW + 20 - u * (HW + 14); return W(w + s * u * 1.1 + 0.07 * Math.sin(u * 13 + k), 0.7, y); }), u => r * (1 - 0.55 * u) * (1 + 0.18 * Math.sin(u * 37 + k)), 7, u => 0.34 + 0.05 * Math.sin(u * 21)); }
  for (let k = 0; k < 60; k++) { const w = zw(0, 6.283); if (!frei(w)) continue; const y = zw(24, 190); graus.sack(W(w, 3.4, y), zw(0.5, 5), zw(2.4, 3.6)); }

  // ---------- Boden: Moder und Blut. Alles läuft in die Mitte, unter das Herz ----------
  festerBoden(welt, 0);
  { const RR = [0, 8, 16, 26, 38, 52, 68, 86, 106, 134], N = 44, pos = [], nor = [], tn = [], uv = [], idx = [];
    RR.forEach(d => { for (let i = 0; i <= N; i++) { const w = (i % N) / N * 6.283, x = Math.sin(w) * d, z = Math.cos(w) * d, k = 0.4 + 0.05 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06); pos.push(x, 0, z); nor.push(0, 1, 0); tn.push(k, k * 0.94, k * 0.94, 0); uv.push(0, 0); } });
    for (let j = 0; j < RR.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } H.dazu(S.boden, 0, 0, { pos, nor, ton: tn, uv, idx }); }
  graus.flecken.push([0, 0, 0, 30, { art: 1 }], [9, 0, 12, 16, { art: 1 }], [-14, 0, -8, 18, { art: 1 }]); for (const [k, w] of pfw.entries()) if (k % 2 === 0) graus.rinnsal(V(Math.sin(w) * 108, 0, Math.cos(w) * 108), V(Math.sin(w + 0.12) * 30, 0, Math.cos(w + 0.12) * 30), zw(2, 3.6));
  for (let k = 0; k < 16; k++) { const w = zw(0, 6.283), d = zw(34, 110); graus.reste(Math.sin(w) * d, Math.cos(w) * d, zw(2, 5), 13); }
  graus.tropfen.push([V(0, HERZ.y - 22, 0), 0.16, 0.13], [V(2.4, HERZ.y - 19, 1), 0.42, 0.09], [V(-3, HERZ.y - 18, 2), 0.5, 0.08]);

  // ---------- Das Herz: eigene Gruppe, sie schlägt. Zugenäht, durch die Naht scheint Kerzenlicht. auf = aufgerissen (Bruder, Auftritt) ----------
  const herz = new T.Group(); herz.position.copy(HERZ); szene.add(herz);
  const form = (a, b, k = 1) => { const s = Math.sin(b), d = 15.5 * k * Math.pow(s, 0.86) * (1 - 0.2 * Math.max(0, -Math.cos(b))) * (1 + 0.1 * Math.sin(3 * a + 1) * s + 0.07 * Math.sin(5 * a - 2 * b) + 0.035 * Math.sin(9 * b + 4 * a)); return V(Math.sin(a) * d, 21 * k * Math.cos(b) * (1 + 0.05 * Math.sin(2 * a)), Math.cos(a) * d); };
  const huelle = offen => { const Hh = new Haufen(1e6), Bh = new Bau({ feld: 1e6 }), g = schrecken({ H: Hh, B: Bh, S, rnd, zw }), gr = new T.Group(), a0 = offen ? 0.62 : 0.045;
    // Der Spalt liegt vorn (zum Astloch hin). Offen klaffen die Ränder nach außen
    const P = (u, v) => { const b = 0.05 + v * 3.04, off = a0 * Math.sin(v * Math.PI) ** 0.8, a = off + u * (6.2832 - 2 * off), nah = Math.min(u, 1 - u), p = form(a, b); if (offen) p.multiplyScalar(1 + 0.42 * Math.exp(-nah * 26) * Math.sin(v * Math.PI)); return p; };
    g.gewebe(S.fleisch, 44, 26, P, (u, v) => 0.4 + 0.07 * Math.sin(u * 40 + v * 9) - 0.2 * Math.exp(-Math.min(u, 1 - u) * 60)); g.gewebe(S.blut, 24, 16, (u, v) => form(6.2832 - u * 6.2832, 0.06 + v * 3, 0.93), () => 0.2);
    for (const s of [0.002, 0.998]) g.strang(S.haut, Array.from({ length: 21 }, (_, i) => P(s, 0.04 + 0.92 * i / 20).multiplyScalar(1.012)), u => 0.5 + 0.35 * Math.abs(Math.sin(u * 23 + s)), 6, () => 0.4);
    for (let k = 0; k < 9; k++) { const a = 0.6 + k * 0.62, n = 12; g.strang(S.fleisch, Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return form(a + 0.5 * Math.sin(u * 5 + k), 0.12 + u * zw(1.9, 2.0) , 1.02); }), u => 1.25 * (1 - 0.75 * u) + 0.12 * Math.sin(u * 29), 6, () => 0.3); }
    if (!offen) for (let k = 0; k < 13; k++) { const b = 0.42 + k * 0.185, y = zw(-0.05, 0.05), l = form(-0.24, b, 1.03), r = form(0.24, b + 0.05 + y, 1.03), m = form(0, b + 0.02, 1.13); g.tau(S.seil, [form(-0.27, b, 0.95), l, m, r, form(0.27, b + 0.05 + y, 0.95)], 0.55, { jeh: 0.22, ton: 0.42 }); for (const e of [l, r]) Bh.rund(S.haut, e.x, e.z, 0.9, 0.7, e.y - 0.5, e.y + 0.5, { seiten: 6, ton: ton(0.34) }); }
    else for (let k = 0; k < 13; k++) { const v = 0.12 + k * 0.062, s = k % 2 ? 0.004 : 0.996, p = P(s, v), q = p.clone().multiplyScalar(1.08); q.y -= zw(2, 6); g.strang(S.seil, g.bogen(p, p.clone().multiplyScalar(1.1), q, 6), () => 0.26, 4, () => 0.4); }
    // Licht von innen: Kerzen, die jemand hineingestellt hat, oder etwas, das so aussieht
    if (!offen) for (let k = 0; k < 9; k++) { const b = 0.52 + k * 0.255, h = zw(0.1, 0.17); Bh.flaeche(S.kerze, [form(0.04, b, 0.965), form(-0.04, b, 0.965), form(-0.044, b + h, 0.965), form(0.044, b + h, 0.965)].map(p => [p.x, p.y, p.z]), ton(0.5)); }
    Bh.backen(gr); Hh.backen(gr); gr.traverse(q => { q.matrixAutoUpdate = q === gr; if (q.isMesh) { q.castShadow = false; } }); herz.add(gr); return gr; };
  const zu = huelle(false), auf = huelle(true); auf.visible = false; herz.zu = zu; herz.auf = auf;
  // Woran es hängt: fünf Adern in die Kuppel, sechs hinüber in die Wand
  for (let k = 0; k < 5; k++) { const w = k * 1.257 + 0.4, a = V(Math.sin(w) * 4, HERZ.y + 18, Math.cos(w) * 4); graus.strang(S.fleisch, graus.bogen(a, V(Math.sin(w) * 9, HERZ.y + 60, Math.cos(w) * 9), W(w, -2, HW + 34), 16), u => 2.6 - 0.6 * u + 0.25 * Math.sin(u * 40), 8, u => 0.34 + 0.05 * Math.sin(u * 33)); }
  for (let k = 0; k < 6; k++) { const w = k * 1.047 + 0.95, p = form(w, 1.05, 0.94).add(HERZ), q = W(w + zw(-0.1, 0.1), -1, HERZ.y + zw(12, 60)); graus.strang(S.fleisch, graus.bogen(p, V().addVectors(p, q).multiplyScalar(0.5).setY(Math.min(p.y, q.y) - zw(2, 12)), q, 15), u => 1.9 - 0.7 * Math.sin(u * Math.PI) + 0.2 * Math.sin(u * 50), 7, u => 0.33 + 0.05 * Math.sin(u * 41)); if (k % 2) for (const u of [0.35, 0.6, 0.8]) graus.sack(V().lerpVectors(p, q, u).setY(p.y + (q.y - p.y) * u - 6), zw(2, 9), zw(2.4, 3)); }
  lichter.laterne(V(0, HERZ.y, 13), 34, 3.4);

  // ---------- Drei Adern vom Herz zu den Säulen, dort der Knoten, den man aufschneidet ----------
  const uebung = ADERN.map(([i, w], n) => { const [x, z, r] = SAEULEN[i], y = STEG + 7 + n * 2, q = umfang(r, y), c = Math.cos(w), s = Math.sin(w), gier = Math.atan2(c, s), p = V(x + c * (q + 4.7), y, z + s * (q + 4.7)), P = (a, h, b) => V(x + c * (q + a) - s * b, y + h, z + s * (q + a) + c * b);
    // Der Knoten verschließt eine Hülle aus Fleisch, die an der Säule sitzt. Darin steht eine Erinnerung (aeternaszenen.js), sie liegt frei, wenn er fällt
    graus.schlund((a, h, b) => P(a, h - 5, b), { h: 11, w: 2.5, tief: 3.7, vor: 4, rippen: 4, dick: 0.8 }); const saum = v => { const o = v * 6.2832, b = Math.sin(o), h = 0.5 - 0.5 * Math.cos(o); return [h * 13.4 - 6.9, b * 3.1 * Math.pow(Math.max(0.02, Math.sin(Math.PI * (0.16 + h * 0.74))), 0.25)]; }; graus.strang(S.fleisch, graus.bogen(P(3.9, -4.7, -2), P(4.5, -5.7, 0), P(3.9, -4.7, 2), 9), () => 0.62, 7, () => 0.38);
    graus.gewebe(S.haut, 26, 6, (u, v) => { const [h, b] = saum(1 - u), k = 1 + 0.75 * v * v; return P(4 - 4.6 * v + 0.3 * Math.sin(u * 40) * Math.sin(v * 3), (h - 0.5) * (1 + 0.28 * v * v) + 0.5, b * k); }, (u, v) => 0.4 + 0.06 * Math.sin(u * 30 + v * 4) - 0.1 * v); for (let k = 0; k < 9; k++) { const [h, b] = saum(k / 9 + 0.03), t = 1.5; graus.strang(S.fleisch, graus.bogen(P(3.6, h, b * 1.05), P(1.6, (h - 0.5) * 1.2 + 0.5, b * 1.7), P(-0.2, (h - 0.5) * t + 0.5 + zw(-1, 1), b * 2 + zw(-1, 1)), 7), u => 0.55 * (1 - 0.6 * u), 5, () => 0.38); }
    graus.gewebe(S.dunkel, 6, 5, (u, v) => P(0.1 + v * 4.1, -4.3 + 0.1 * Math.sin(u * 9 + v * 7), (u - 0.5) * 6 * (1 - 0.35 * v)), () => 0.4);
    const H2 = new Haufen(1e6), B2 = new Bau({ feld: 1e6 }), g2 = schrecken({ H: H2, B: B2, S, rnd, zw }), g = new T.Group();
    g2.gewebe(S.fleisch, 14, 9, (u, v) => { const a = u * 6.2832, b = 0.06 + v * 3.02, d = 1.75 * (1 + 0.14 * Math.sin(3 * a + n) + 0.1 * Math.sin(5 * b)); return V(Math.sin(a) * Math.sin(b) * d, Math.cos(b) * d * 1.2, Math.cos(a) * Math.sin(b) * d); }, u => 0.4 + 0.06 * Math.sin(u * 31));
    for (let k = 0; k < 8; k++) { const a = k * 0.785, e = zw(2.6, 4.6); g2.strang(S.fleisch, g2.bogen(V(Math.sin(a) * 1.2, Math.cos(a) * 1.4, -0.4), V(Math.sin(a) * 2.6, Math.cos(a) * 2.9, -0.4), V(Math.sin(a) * e, Math.cos(a) * e, -1.7), 6), u => 0.5 * (1 - 0.8 * u), 5, () => 0.36); }
    for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.2, f = (b, d) => { const m = 1.83 * (1 + 0.14 * Math.sin(3 * (a + d) + n) + 0.1 * Math.sin(5 * b)); return [Math.sin(a + d) * Math.sin(b) * m, Math.cos(b) * m * 1.2, Math.cos(a + d) * Math.sin(b) * m]; }; for (const [b0, b1] of [[0.5, 1.1], [1.2, 1.9], [2, 2.6]]) B2.flaeche(S.schwach, [f(b0, 0), f((b0 + b1) / 2, 0.09), f(b1, 0), f((b0 + b1) / 2, -0.09)], ton(0.5)); }
    B2.backen(g); H2.backen(g); g.traverse(m => { m.matrixAutoUpdate = m === g; m.castShadow = false; }); g.position.copy(p); g.rotation.y = gier; szene.add(g);
    const an = form(Math.atan2(x, z), 1.75, 0.95).add(HERZ), ader = new Schlauch(szene, S.fleisch, { a: P(5.8, 0.6, 0), b: an, r: 1.25, durch: 9, dick: u => 1 + 0.5 * u });
    lichter.laterne(P(4.6, -1.4, 0.6), 10, 1.6); return { p: p.clone(), netz: g, gier, ader, P, nr: n }; });

  // ---------- Astloch (Ankunft) und Altar der Vesper ----------
  const rundboden = (x, z, y, r, t = 0.48) => { const N = 26, Q = (w, d, h) => [x + Math.cos(w) * d, h, z + Math.sin(w) * d]; for (let i = 0; i < N; i++) { const a = -i / N * 6.283, b = -(i + 1) / N * 6.283; for (const [d0, d1] of [[0.01, r * 0.5], [r * 0.5, r]]) B.flaeche(S.holz, [Q(a, d0, y), Q(a, d1, y), Q(b, d1, y), Q(b, d0, y)], ton(zw(t - 0.05, t + 0.06))); B.flaeche(S.holz, [Q(b, 0.01, y - 0.6), Q(b, r, y - 0.6), Q(a, r, y - 0.6), Q(a, 0.01, y - 0.6)], ton(0.26)); B.flaeche(S.holz, [Q(a, r, y - 0.6), Q(b, r, y - 0.6), Q(b, r, y), Q(a, r, y)], ton(0.4), 0.4); } festeSaeule(welt, V(x, y - 0.3, z), 0.3, r); stege.push({ x, z, y, r }); };
  { const o = ORTE.ankunft.p, z = o.z + 4; rundboden(0, z, STEG, 9.5); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) B.balken(S.holz, V(s * (2 + k * 3), STEG - 0.6, z - 6 + k * 2.4), V(s * (3 + k * 3.4), STEG - 15, R - 1), 0.7);
    const p = W(0, 0.4, STEG + 5.4); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, b = a + 6.283 / 16; B.flaeche(S.dunkel, [[0, p.y, p.z], [Math.cos(b) * 5.6, p.y + Math.sin(b) * 6.4, p.z], [Math.cos(a) * 5.6, p.y + Math.sin(a) * 6.4, p.z]], ton(0.05)); const e = V(Math.cos(a) * 6, p.y + Math.sin(a) * 6.8, p.z + 1), f = V(Math.cos(b) * 6, p.y + Math.sin(b) * 6.8, p.z + 1); graus.strang(S.fleisch, [e, V().lerpVectors(e, f, 0.5).add(V(0, 0, -1.6)), f], () => 1.1 + 0.3 * Math.sin(k * 2.3), 6, () => 0.36); }
    for (const s of [-1, 1]) laterne(s * 7, STEG, z - 4.4, 2.6); graus.haut(V(-9, STEG + 15, R - 4), V(-3, STEG + 16, R - 4), V(-4, STEG + 9, R - 5), V(-9, STEG + 8, R - 5)); }
  { const o = ORTE.altar.p, z = o.z - 5, y = STEG; rundboden(0, z, y, 16, 0.44); for (const s of [-1, 1]) { B.balken(S.holz, V(s * 6, y - 0.6, z + 9), V(s * 9, y - 22, -R + 2), 1.1); B.balken(S.holz, V(s * 13, y - 0.6, z + 3), V(s * 15, y - 16, -R + 2), 0.9); }
    // Hinten ein Stein, zu dem Generationen gepilgert sind: Kerzen, Tücher, Knien
    B.rund(S.fels, 0, z - 9, 4.6, 4.2, y, y + 1.5, { seiten: 9, ton: ton(0.4), deckel: true }); B.rund(S.blut, 0, z - 9, 3.4, 3.4, y + 1.4, y + 1.54, { seiten: 12, ton: ton(0.4) }); festeSaeule(welt, V(0, y + 0.75, z - 9), 0.75, 4.6); for (const s of [-1, 1]) { kerzen(V(s * 6.6, y, z - 8), 16, 2, 1, 0, 1.6); lichter.laterne(V(s * 6.6, y + 1, z - 8), 12, 1.8); bahn(V(s * 11.5, y + 26, -R + 7), s * -0.1, 4.4, 22); laterne(s * 13.4, y, z + 5, 3); kerzen(V(s * 10, y, z + 9.6), 6, 1.4, 0.8, s * -0.5, 0.4); }
    const p = W(Math.PI, 2.2, y + 22); maske(lage(p, 0, 0.12), 9, 0.5, 1, 1.2, 2, 1); graus.gewebe(S.blut, 4, 10, (u, v) => V((u - 0.5) * 3.2 * (1 - 0.3 * v), y + 13 - v * 11.4, p.z + 5.6 + 0.3 * Math.sin(u * 9 + v * 6) - v * 1.4), () => 0.4);
    for (const [a, b, g, art] of [[-4, -3.6, 0, 2], [-2, -4.2, 0.1, 2], [0.4, -3.9, -0.1, 2], [2.6, -4.3, 0, 2], [4.8, -3.5, -0.2, 2], [-6.2, -2.2, 0.4, 2], [6.6, -1.6, -0.5, 2], [-8.4, 3, 1, 0], [8.8, 2.2, -0.9, 0]]) volk.dazu(V(a, y, z + b), Math.PI + g, art, zw(0.95, 1.05)); graus.flecken.push([0, y + 0.02, z - 4, 6, { art: 1 }]); for (const s of [-1, 1]) graus.sack(V(s * 9, y + 17, z - 6), 4, 3); }

  volk.bauen(gruppe); graus.saeckeBauen(gruppe);
  B.backen(gruppe, { schatten: s => ![S.kerze, S.fenster, S.strick].includes(s) }); H.backen(gruppe, s => s === S.dunkel);
  lichter.bauen(gruppe); strahlenBauen(gruppe, [[-20, -14, 30], [16, 10, 38], [-46, 34, 22], [44, 30, 24], [4, -52, 26], [30, -34, 20]]); staubBauen(gruppe);

  const kuppel = himmelBauen(szene);
  WELT.dunstOben.value = 60; WELT.dunstUnten.value = -30; WELT.weite.value = 330; WELT.nass.value = 0.6; WELT.tonSonne.value.set(1.1, 0.86, 0.78); WELT.tonSchatten.value.set(1.3, 1.02, 0.98);
  if (grafik) { grafik.tagLicht(SONNE, { mitte: V(0, 60, 0), feld: 160, weit: 420, zahlen: WELT.lampenZahl }); grafik.kamera.far = 1800; grafik.kamera.near = 0.1; grafik.kamera.updateProjectionMatrix(); }
  // Der Schlag: zwei kurze Stöße, dann Pause. takt = Sekunden je Schlag (aeternaszenen.js macht ihn schneller)
  herz.takt = 1.7; herz.t = 0; const stoss = (t, m, b) => Math.exp(-(((t - m) / b) ** 2));
  const bild = (dt, kamera, fuss) => { WELT.zeit.value += dt; kuppel.position.copy(kamera.position); lichter.bild(kamera, fuss); volk.bild(kamera); herz.t += dt / herz.takt; const t = herz.t % 1, k = 0.05 * stoss(t, 0.12, 0.05) + 0.032 * stoss(t, 0.3, 0.06); herz.schlag = t; herz.scale.set(1 + k, 1 - k * 0.55, 1 + k); for (const u of uebung) u.ader.bild(dt); };
  return { welt: 'aeterna', musik: 'aeterna', kreis: 15.5, ziel: { x: 0, z: ORTE.altar.p.z - 3 }, sperre: [{ x: 0, z: -104, r: 22 }], verloren: 'Auch du schlägst jetzt mit', szenen, gruppe, anker: [], staemme, bild, ORTE, STEG, uebung, stege, herz, stoffe: S, flecken: graus.flecken, tropfen: graus.tropfen, saecke: graus.saecke, leute: [] };
}
