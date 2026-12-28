// Die Naht: ein Damm quer durch die Schlucht vor Aeterna. Riesenstämme stehen Schulter an Schulter, mit haushohen Seilen zusammengenäht, und
// in den Lücken wohnen Menschen, Stube über Stube. Die Vesper hat sie dorthin gebracht: jeder Zehnte gehört den Requien. Man kommt von
// Süden durch die Schlucht, schlägt drei Käfige auf und landet auf der Waage, einem Balkon mitten in der Wand. Dort beginnt die Fütterung.
// Gleiche Schnittstelle wie wald.js und stadt.js. Die Stuben sind gerechnet (stoffe.js, stuben), das Volk steht in volk.js, Szenen: nahtszenen.js.
import * as T from 'drei';
import { festerBoden, festeSaeule, festerQuader } from './physik.js?v=r0.5';
import { PALETTE } from './farben.js?v=r0.5';
import { SONNE, WELT, STUBE, toon, glut } from './stoffe.js?v=r0.5';
import { Bau, vieleck } from './baukasten.js?v=r0.5';
import { Lichter } from './lichter.js?v=r0.5';
import { himmelBauen } from './himmel.js?v=r0.5';
import { NAMEN } from './namen.js?v=r0.5';
import { Haufen, werkstatt } from './werkstatt.js?v=r0.5';
import { schrecken, schreckenStoffe } from './schrecken.js?v=r0.5';
import { holzbau } from './holzbau.js?v=r0.5';
import { Volk } from './volk.js?v=r0.5';
import * as szenen from './nahtszenen.js?v=r0.5';

export { Zweiseil as Seile } from './zweiseil.js?v=r0.5';
export { Kampf } from './kampf.js?v=r0.5';
export { KampfTouch as Finger } from './kampftouch.js?v=r0.5';

const V = (x, y, z) => new T.Vector3(x, y, z), M = 1.6;
export const NAME = NAMEN.naht, STIMMUNG = 'schlucht';
export const STEG = 42;          // m: Höhe der Hauptgasse, der Waage und der Ankunft
export const ORTE = {
  ankunft: { p: V(3, STEG + 0.12, 193.6), blick: 0 },
  waage: { p: V(0, STEG + 0.12, -95), blick: Math.PI },
  trog: V(0, 0, 4), west: V(-46, 0, 26), ost: V(50, 0, 18), amme: V(0, 0, -12),
};
// Hier greift die Amme in die Wand: Lücken links und rechts der Waage, Höhe des Lochs, Abstand, in dem sie davorsteht
const ERNTE = [2, 4, 7, 9], GRIFF = STEG + 7.6, DAVOR = 25;
export const START = ORTE.ankunft.p, START_BLICK = ORTE.ankunft.blick;
export const RAND = 240;

// Die Wand liegt auf einem Bogen um ZC, Pfosten i steht im Winkel i · DW links und rechts der Mitte
const ZC = 60, R = 190, DW = 0.1735, NP = 6, RP = 10.5, HW = 128, WAAGE = { x: 0, z: -103, r: 17 };
// Freie Stämme vor der Wand: [x, z, r, Höhe]. 0 = Ankunft, 1 bis 3 tragen die Käfige
const PFAEHLE = [
  [-1.6, 208, 8.3, 150], [30, 128, 7.4, 112], [-56, 78, 8, 120], [47, -62, 7.6, 116],
  [58, 70, 8, 124], [-76, 6, 8.2, 118], [80, 6, 8, 126], [-46, -64, 7.4, 108], [-30, 142, 7.4, 128], [74, 142, 8, 132], [-84, 134, 7.8, 122], [104, 82, 7.6, 118], [-112, 66, 8, 126], [116, -20, 7.6, 112], [-114, -26, 7.6, 116], [42, 184, 7.8, 136], [-50, 190, 8, 140],
];
const KAEFIGE = [[1, 2.9], [2, -0.35], [3, 1.75]];     // Stamm und Richtung (Winkel), in der Reihenfolge des Flugs

// Hier steht so viel Holz, dass abgefaste Kanten nur Last wären: Balken und Kisten ohne Fase
function grob(b) { b.quader = (stoff, m, x, y, z, o) => Bau.prototype.quader.call(b, stoff, m, x, y, z, { ...o, fase: 0 }); return b; }

export function gelaendeBauen(szene, welt, { grafik } = {}) {
  const gruppe = new T.Group(); szene.add(gruppe);
  let saat = 9091; const rnd = () => (saat = (saat * 16807) % 2147483647) / 2147483647, zw = (a, b) => a + rnd() * (b - a);
  const H = new Haufen(170), B = grob(new Bau({ feld: 170 })), lichter = new Lichter(), volk = new Volk();
  const S = { rinde: toon('rinde', { ton: true, muster: 'rinde' }), laub: toon('laub', { ton: true, muster: null }), dunkel: toon('rinde', { ton: true, muster: null }), holz: toon('holz', { ton: true }), eisen: toon('eisen', { ton: true, muster: null }), seil: toon('seil', { ton: true, muster: null }),
    stuben: toon('holz', { ton: true, muster: 'stuben' }), dach: toon('schindel', { ton: true, muster: 'ziegel' }), fels: toon('stein2', { ton: true, muster: null }), boden: toon('erde', { ton: true, muster: 'erde' }), blut: toon('blut', { ton: true, muster: 'fleisch', beidseitig: true }),
    maske: toon('maske', { ton: true, muster: null, beidseitig: true }), banner: toon('banner', { ton: true, muster: null, beidseitig: true }), schnitt: toon('hell', { ton: true, muster: null, beidseitig: true }), leinen: toon('leinen', { ton: true, muster: null, beidseitig: true }),
    kerze: glut(PALETTE.lampe[0], 1.5), fenster: glut(PALETTE.lampe[1], 1.02), wachs: toon('hell', { ton: true, muster: null }) };
  schreckenStoffe(S); for (const n of ['fleisch', 'knochen', 'haut', 'strick', 'eisen', 'banner', 'schnitt', 'kerze', 'fenster', 'wachs', 'laub', 'boden', 'blut', 'maske', 'fels', 'leinen']) S[n].weit = true;
  const staemme = [], stege = [], HOEHE = 104 * M;
  const { stamm, ast, maske, lage, laterne, kerzen, bahn, strahlenBauen, staubBauen } = werkstatt({ H, B, S, lichter, rnd, zw, welt, staemme, M, HOEHE }), graus = schrecken({ H, B, S, rnd, zw });
  const umfang = (r, y) => r * (1 - 0.0022 * y), schlank = h => 1 - 0.0022 * h, ton = t => [t, t, t], drehung = g => new T.Quaternion().setFromAxisAngle(V(0, 1, 0), g);
  const pfosten = []; for (let i = -NP; i <= NP; i++) { const w = i * DW; pfosten.push([Math.sin(w) * R, ZC - Math.cos(w) * R, RP * (i ? zw(0.94, 1.06) : 1.12), w]); }
  const platz = [...PFAEHLE.map(([x, z, r]) => [x, z, r]), ...pfosten.map(([x, z, r]) => [x, z, r])], NR = PFAEHLE.length;   // Pfosten i der Wand = platz[NR + i]
  const { rundsteg, bruecke, haus, nest } = holzbau({ B, S, lichter, rnd, zw, welt, stege, platz, umfang, laterne });

  // ---------- Freie Stämme: tote Riesen, oben abgebrochen, behängt mit Vorrat ----------
  PFAEHLE.forEach(([x, z, r, h], i) => {
    stamm(x, z, r, { hoehe: h, oben: schlank(h), naht: 0.3 }); const w0 = zw(0, 6.3), o = umfang(r, h);
    for (let k = 0; k < 9; k++) { const w = w0 + k / 9 * 6.283; ast(V(x + Math.cos(w) * o * 0.72, h - 3, z + Math.sin(w) * o * 0.72), V(Math.cos(w) * 0.3, 0, Math.sin(w) * 0.3), zw(4, 9), zw(1.2, 2.1), zw(1.8, 4)); }   // der gesplitterte Stumpf
    for (let k = 0; k < 5; k++) { const w = w0 + k * 1.26 + zw(-0.3, 0.3), y = zw(54, h - 12), p = ast(V(x + Math.cos(w) * umfang(r, y) * 0.6, y, z + Math.sin(w) * umfang(r, y) * 0.6), V(Math.cos(w), 0, Math.sin(w)), zw(10, 19), zw(0.8, 1.4), zw(0.15, 0.7)); ast(p[2], V(Math.cos(w + 0.9), 0, Math.sin(w + 0.9)), zw(5, 9), 0.45, zw(0.2, 0.9)); if (i > 3 && rnd() < 0.75) graus.sack(V(p[3].x, p[3].y - 0.3, p[3].z), zw(4, 14), zw(2.4, 3.2)); }
    if (i > 3) for (let k = 0; k < 2; k++) graus.ranke(x + Math.cos(w0 + k * 2) * r * 1.2, z + Math.sin(w0 + k * 2) * r * 1.2, w0 + k * 2, zw(12, 24), zw(0.4, 0.8));
  });

  // ---------- Schlucht: Säulen aus Fels, links und rechts, sie halten den Damm ----------
  const saeule = (x, z, r, h, fest) => { const t = zw(0.36, 0.5), y1 = h * zw(0.45, 0.7), a = zw(0, 1); B.turm(S.fels, x, z, vieleck(6, r, a), [[1.12, -1], [1, 6], [0.98, y1]], { ton: ton(t) }); B.turm(S.fels, x + zw(-1.6, 1.6), z + zw(-1.6, 1.6), vieleck(6, r * 0.88, a), [[1, y1 - 1], [0.95, h]], { ton: ton(t * 1.08) }); if (fest) { festeSaeule(welt, V(x, h / 2, z), h / 2, r * 0.95); staemme.push({ x, z, r: r * 0.95, h: h - 2 }); } };
  for (const s of [-1, 1]) for (let reihe = 0; reihe < 3; reihe++) for (let z = -70; z < 330; z += 17.5) { const weit = 172 + 14 * Math.sin(z * 0.03 + s) - 24 * Math.max(0, (z - 150) / 120) + reihe * 19; saeule(s * (weit + zw(-3, 3)), z + zw(-3, 3) + reihe * 7, zw(9, 12.5), zw(96, 140) + reihe * 24, reihe === 0 && z < 250); }
  for (let k = 0; k < 26; k++) { const w = zw(-1, 1), d = zw(300, 380); stamm(Math.sin(w) * d, 20 + Math.cos(w) * d, zw(6, 10), { hoehe: 150, seg: 9, stufen: [0, 4, 14, 1e9], fest: false, ton: 0.42 }); }   // der Weg zurück nach Immerruh

  // ---------- Boden: Schlamm, vor der Wand der Trog ----------
  festerBoden(welt, 0); for (const s of [-1, 1]) festerQuader(welt, V(s * 196, 130, 100), V(6, 130, 240)); festerQuader(welt, V(0, 130, 292), V(210, 130, 6));   // hinter den Felsen ist Schluss
  { const RR = [0, 8, 16, 26, 38, 52, 66, 82, 100, 124, 152, 188, 240, 320, 450, 1700], N = 40, pos = [], nor = [], tn = [], uv = [], idx = [];
    RR.forEach((d, j) => { for (let i = 0; i <= N; i++) { const w = (i % N) / N * 6.283, x = Math.sin(w) * d, z = Math.cos(w) * d, k = 0.43 + 0.05 * Math.sin(x * 0.07 + 1) * Math.cos(z * 0.06); pos.push(x, 0, z); nor.push(0, 1, 0); tn.push(k, k, k, 0); uv.push(0, 0); } });
    for (let j = 0; j < RR.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    H.dazu(S.boden, 0, 0, { pos, nor, ton: tn, uv, idx }); }

  // ---------- Die Wand ----------
  // Rahmen einer Lücke: P(a, y, v) = a quer (nach rechts, vom Wald aus gesehen), y hoch, v vor der Achse der Pfosten
  const rahmen = w => { const c = Math.cos(w), s = Math.sin(w), x = Math.sin(w) * R * Math.cos(DW / 2), z = ZC - Math.cos(w) * R * Math.cos(DW / 2), m = new T.Matrix4().makeRotationY(-w).setPosition(x, 0, z); return { m, gier: -w, n: V(-s, 0, c), P: (a, y, v) => V(a, y, v).applyMatrix4(m) }; };
  const blende = (F, a0, a1, y0, y1, v, hell) => { const pos = [], nor = [], tn = [], uv = [], n = Math.max(1, Math.round((y1 - y0) / 12)), idx = [];   // eine Hausfront mit Stuben
    for (let j = 0; j <= n; j++) for (const a of [a0, a1]) { const y = y0 + (y1 - y0) * j / n, p = F.P(a, y, v), t = hell * (0.62 + 0.38 * Math.min(1, y / 46)); pos.push(p.x, p.y, p.z); nor.push(F.n.x, 0, F.n.z); tn.push(t, t, t, 0); uv.push(-a + F.nr * 300 * STUBE.b, y); }
    for (let j = 0; j < n; j++) { const q = j * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } H.dazu(S.stuben, F.P(0, 0, v).x, F.P(0, 0, v).z, { pos, nor, ton: tn, uv, idx }); };
  const streben = (F, y, t, a, v) => { for (const s of a) B.balken(S.holz, F.P(s, y - 0.3, v + t - 0.5), F.P(s, y - t * 1.1, v - 0.4), 0.34); };
  const gelaender = (F, y, a0, a1, v, offen = null) => { const n = Math.max(1, Math.round((a1 - a0) / 2.6)); for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; if (offen && Math.abs(a - offen) < 2.6) continue; B.balken(S.holz, F.P(a, y, v), F.P(a, y + 1.12, v), 0.12); const b = a + (a1 - a0) / n; if (k < n && !(offen && Math.abs(b - offen) < 2.6)) for (const h of [0.56, 1.08]) B.balken(S.holz, F.P(a, y + h, v), F.P(b, y + h, v), 0.07); } };
  const deck = (F, a0, a1, y, v0, v1, t = 0.5) => { const m = F.m.clone().multiply(new T.Matrix4().makeTranslation((a0 + a1) / 2, y - 0.16, (v0 + v1) / 2)), h = [(a1 - a0) / 2, 0.16, (v1 - v0) / 2]; B.quader(S.holz, m, ...h, { fase: 0.04, ohne: '', ton: ton(t) }); festerQuader(welt, V().setFromMatrixPosition(m), V(...h), drehung(F.gier)); };
  // Leine von a nach b, daran Wäsche. Dazwischen hängt manchmal Haut
  const leine = (a, b, n, durch = 1.2) => { const pt = []; for (let k = 0; k <= 10; k++) { const u = k / 10; pt.push(V().lerpVectors(a, b, u).setY(a.y + (b.y - a.y) * u - durch * 4 * u * (1 - u))); } B.rohr(S.seil, pt, 0.035, { seiten: 3 }); const d = V().subVectors(b, a).setY(0).normalize(); for (let k = 0; k < n; k++) { const u = (k + 0.7) / (n + 0.4), p = V().lerpVectors(a, b, u).setY(a.y + (b.y - a.y) * u - durch * 4 * u * (1 - u)), br = zw(0.35, 0.75), l = zw(0.9, 1.9), t = zw(0.34, 0.58), q = (e, y) => [p.x + d.x * e, p.y - y, p.z + d.z * e]; B.flaeche(rnd() < 0.14 ? S.haut : rnd() < 0.3 ? S.banner : S.leinen, [q(-br, l * zw(0.85, 1)), q(0, l * 1.04), q(br, l * zw(0.8, 1)), q(br * 0.94, 0), q(-br * 0.94, 0)], ton(t)); } };
  // Seil, so dick wie ein Haus: aus einem Loch im Stamm quer über die Lücke in den nächsten
  const stich = (a, b, n, r, wulst, na = n, nb = n) => { const mitte = V().addVectors(a, b).multiplyScalar(0.5).addScaledVector(n, wulst); mitte.y -= 1.6 + r; const hin = V().addScaledVector(na, -1.4).add(a), her = V().addScaledVector(nb, -1.4).add(b); graus.tau(S.seil, [hin, ...graus.bogen(V().addScaledVector(na, 0.7).add(a), mitte, V().addScaledVector(nb, 0.7).add(b), 11), her], r, { ton: zw(0.36, 0.46) });
    for (const [e, q] of [[a, na], [b, nb]]) { const t = V(-q.z, 0, q.x), g = r * 1.7, P = (w, d, v) => V(e.x + t.x * Math.cos(w) * d + q.x * v, e.y + Math.sin(w) * d * 1.5 - 0.5 * r, e.z + t.z * Math.cos(w) * d + q.z * v); graus.gewebe(S.fleisch, 9, 3, (u, v) => { const w = u * 6.283, d = g * (0.35 + 0.8 * v) * (1 + 0.13 * Math.sin(w * 3 + e.y)); return P(w, d, [-0.5, 0.5, 0.42, -0.35][Math.round(v * 3)] * r); }, (u, v) => 0.2 + 0.26 * v);   // die Wunde: ein Wulst rund um das Tau
      const l = zw(5, 16), y0 = e.y - g * 1.3; graus.gewebe(S.blut, 2, 5, (u, v) => V(e.x + t.x * (u - 0.5) * r * 1.5 * (1 - 0.75 * v) + q.x * (0.28 - 0.0011 * l * v), y0 + 1 - l * v, e.z + t.z * (u - 0.5) * r * 1.5 * (1 - 0.75 * v) + q.z * (0.28 - 0.0011 * l * v)), () => 0.4); } };

  pfosten.forEach(([x, z, r, w], i) => {
    stamm(x, z, r, { hoehe: HW, oben: schlank(HW), naht: 0.55, ton: 0.5 });
    const n = V(-Math.sin(w), 0, Math.cos(w)), q = umfang(r, HW);   // Kappe aus Bohlen, darüber ein Haus oder ein Turm
    B.rund(S.holz, x, z, q + 1.6, q + 1.6, HW - 0.6, HW, { seiten: 20, ton: ton(0.42) }); if (i % 2 === 0 && i !== NP) haus(x + n.x * 1.5, HW, z + n.z * 1.5, -w, 9, 8, 5.4);
    // Nester am Stamm, oben mehr als unten
    for (let k = 0; k < 3; k++) if (Math.abs(i - NP) > 1 || k === 2) nest(NR + i, Math.PI / 2 + w + zw(-0.5, 0.5), 62 + k * 19 + zw(-4, 4), zw(4.4, 6), zw(3.6, 4.4), rnd() < 0.4 ? 5 : 3.2);
  });
  const ernte = [];
  for (let i = 0; i < 2 * NP; i++) {
    const w = (i - NP + 0.5) * DW, F = rahmen(w); F.nr = i; const mitte = i === NP - 1 || i === NP, halb = 9.2;
    // Hausblöcke übereinander, jeder springt anders weit vor, mit einem Dach auf dem Absatz
    let y = 0, k = 0, alt = null; while (y < HW - 9) { const reihen = 3 + Math.floor(rnd() * 3), o = Math.min(HW - 4, y + reihen * STUBE.h), v = y < 30 ? 1.2 + (k % 2) * 1.2 : [4.6, 1.4, 3.4, 0.6, 5.6][(k + i * 2) % 5], t = zw(0.36, 0.6);
      if (y <= GRIFF && o > GRIFF) F.griff = v; blende(F, -halb, halb, y, o, v, t); festerQuader(welt, F.P(0, (y + o) / 2, v - 5), V(halb, (o - y) / 2, 5), drehung(F.gier)); if (alt != null && v > alt + 0.5) { const p = [F.P(-halb, y, alt), F.P(halb, y, alt), F.P(halb, y, v), F.P(-halb, y, v)].map(q => [q.x, q.y, q.z]); B.flaeche(S.holz, p, ton(0.24)); for (const a of [-5.4, 0, 5.4]) B.balken(S.holz, F.P(a, y - 0.1, v - 0.2), F.P(a, y - 3, alt), 0.3); }
      if (alt != null && v < alt - 0.5 && y > 28) { const g = 2.2, p = [F.P(-halb, y - 0.35, alt + 0.7), F.P(halb, y - 0.35, alt + 0.7), F.P(halb, y + g, v), F.P(-halb, y + g, v)].map(q => [q.x, q.y, q.z]); B.flaeche(S.dach, p, ton(zw(0.42, 0.54))); }
      // Balkon am Fuß des Blocks
      if (y > 26 && Math.abs(y - STEG) > 5 && y < HW - 16 && (k % 2 === 0 || rnd() < 0.5)) { const vb = v + 3.1; deck(F, -halb + 0.6, halb - 0.6, y, v - 0.3, vb); streben(F, y, 2.6, [-7, 0, 7], v); gelaender(F, y, -halb + 0.8, halb - 0.8, vb - 0.15); lichter.laterne(F.P(zw(-6, 6), y + 2.3, v + 0.7), 8, 1.5);
        const leute = 2 + Math.floor(rnd() * 3); for (let q = 0; q < leute; q++) { const vorn = rnd() < 0.55; volk.dazu(F.P(-6.6 + 13.2 * (q + zw(0.2, 0.8)) / leute, y, vorn ? vb - 0.55 : v + zw(0.7, 1.5)), F.gier + (vorn ? zw(-0.3, 0.3) : zw(-1.8, 1.8)), vorn ? 1 : 0, zw(0.93, 1.06)); }
        if (rnd() < 0.55) leine(F.P(-7.4, y + 3.2, vb - 0.3), F.P(7.4, y + zw(2.9, 3.6), vb - 0.3), 4 + Math.floor(rnd() * 4)); if (rnd() < 0.5) B.kiste(S.holz, F.P(7, 0, v + 0.9).x, F.P(7, 0, v + 0.9).z, 1.1, 1.1, y, y + 1, { dreh: F.gier, ton: ton(0.44) }); }
      alt = v; y = o; k++; }
    festerQuader(welt, F.P(0, HW + 60, -9), V(26, 60, 4), drehung(F.gier));   // über den Kamm geht es nicht: dahinter ist nichts gebaut
    // Kranz: Wehrgang mit Dächern
    deck(F, -13, 13, HW - 4, -2, 7, 0.46); gelaender(F, HW - 4, -9, 9, 6.6); if (i % 3 !== 1) { const p = F.P(0, 0, 1); haus(p.x, HW - 4, p.z, F.gier, 8, 6, rnd() < 0.5 ? 5.2 : 3.6); } for (const a of [-6, 5]) volk.dazu(F.P(a + zw(-1, 1), HW - 4, 5.9), F.gier + zw(-0.4, 0.4), 1);
    // Hauptgasse: läuft auf ganzer Länge vor den Stämmen
    const b = 15.9; deck(F, -b, b, STEG, 10.4, 16.6, 0.52); for (const a of [-11.5, 11.5]) { B.balken(S.holz, F.P(a, STEG - 0.4, 15.6), F.P(a * 1.12, STEG - 8, 7.4), 0.5); B.balken(S.holz, F.P(a, STEG - 0.4, 12.4), F.P(a * 1.12, STEG - 5, 8), 0.36); } B.balken(S.holz, F.P(-b, STEG - 0.5, 15.9), F.P(b, STEG - 0.5, 15.9), 0.4, 0.4, { ton: ton(0.4) });
    for (const [a0, a1] of [[-8.6, -3.4], [3.4, 8.6]]) deck(F, a0, a1, STEG, 0.5, 10.6, 0.46);   // Stege hinüber zu den Stuben
    if (!mitte) { gelaender(F, STEG, -b, b, 16.3, zw(-6, 6)); for (const a of [-12, 0.5]) { const p = F.P(a, 0, 15.9); laterne(p.x, STEG, p.z); } for (let q = 0; q < 5; q++) { const vorn = q < 2; volk.dazu(F.P(zw(-14, 14), STEG, vorn ? 15.7 : zw(11.2, 14.6)), F.gier + (vorn ? zw(-0.3, 0.3) : zw(-3, 3)), vorn ? 1 : rnd() < 0.2 ? 2 : 0, zw(0.93, 1.06)); }
      // Stände, Kisten, Wäsche quer über die Gasse
      { const a = zw(4, 10) * (rnd() < 0.5 ? -1 : 1), t = [F.P(a - 1.8, STEG + 2.3, 13), F.P(a + 1.8, STEG + 2.3, 13), F.P(a + 1.8, STEG + 2.9, 10.8), F.P(a - 1.8, STEG + 2.9, 10.8)]; B.flaeche(S.banner, t.map(p => [p.x, p.y, p.z]), ton(0.5)); for (const s of [-1.7, 1.7]) B.balken(S.holz, F.P(a + s, STEG, 12.9), F.P(a + s, STEG + 2.35, 12.9), 0.1); const p = F.P(a, 0, 12.3); B.kiste(S.holz, p.x, p.z, 3, 0.9, STEG, STEG + 0.95, { dreh: F.gier, ton: ton(0.42) }); for (const s of [-1, 0.1, 1]) graus.sack(F.P(a + s, STEG + 2.5, 12.6), 0.2, 0.9); }
      leine(F.P(-13, STEG + 6.5, 9), F.P(-4, STEG + 5.6, 15.8), 6, 0.8); } 
    // Das Loch, in das sie greift: aufgerissene Bohlen, dahinter schwarz, unten läuft es heraus
    if (ERNTE.includes(i)) {
      const v = F.griff, w0 = zw(0, 6.3), rand = k => { const w = w0 + k / 13 * 6.283, d = 3.6 + 1.1 * Math.sin(k * 2.7 + i) + 0.7 * Math.sin(k * 5.1); return [Math.cos(w) * d * 1.12, Math.sin(w) * d * 0.92]; };
      const ring = Array.from({ length: 13 }, (_, k) => rand(k)), Q = (a, y, t = 0.12) => { const p = F.P(a, GRIFF + y, v + t); return [p.x, p.y, p.z]; }; for (let k = 0; k < 13; k++) B.flaeche(S.dunkel, [Q(0, 0), Q(...ring[k]), Q(...ring[(k + 1) % 13])], ton(0.05));
      ring.forEach(([a, y], k) => { const l = Math.hypot(a, y), e = zw(0.45, 0.8), p = F.P(a * 1.22, GRIFF + y * 1.22, v + 0.1), q = F.P(a * e, GRIFF + y * e, v + zw(0.9, 2.6)); B.balken(S.holz, p, q, zw(0.25, 0.6), 0.16, { ton: ton(zw(0.34, 0.6)) }); if (k % 3 === 0) B.balken(S.holz, F.P(a * 1.5, GRIFF + y * 1.4, v + 0.2), F.P(a * 0.8 + zw(-1, 1), GRIFF + y * 0.8 - l * 0.2, v + zw(0.6, 1.4)), 0.4, 0.2, { ton: ton(0.42) }); });
      for (let k = 0; k < 4; k++) { const a = -2.7 + k * 1.8 + zw(-0.5, 0.5), l = zw(5, 6.6), br = zw(0.5, 1.2); graus.gewebe(S.blut, 2, 5, (u, s) => F.P(a + (u - 0.5) * br * (1 - 0.7 * s), GRIFF - 2.6 - l * s, v + 0.16), () => 0.4); }
      ernte.push({ ...(p => ({ x: p.x, z: p.z }))(F.P(0, 0, v + DAVOR)), gier: F.gier + Math.PI, loch: F.P(0, GRIFF, v - 0.6) });
    }
    // Die Naht selbst: gekreuzte Seile, Loch für Loch hinauf
    const A = pfosten[i], C = pfosten[i + 1], loch = (p, s, h) => { const q = umfang(p[2], h) * 0.98, d = p[3] + Math.PI / 2 - s * 0.42; return V(p[0] + Math.cos(d) * q, h, p[1] + Math.sin(d) * q); }, aus = (p, s) => { const d = p[3] + Math.PI / 2 - s * 0.42; return V(Math.cos(d), 0, Math.sin(d)); };
    for (let h = 13, z = 0; h < HW - 10; h += 21, z++) { if (Math.abs(h + 5 - STEG) < 7) h += 9; stich(loch(A, 1, h), loch(C, -1, h + 9), F.n, zw(0.75, 1), 3.2, aus(A, 1), aus(C, -1)); stich(loch(C, -1, h), loch(A, 1, h + 9), F.n, zw(0.75, 1), 4.8, aus(C, -1), aus(A, 1)); }
  }

  // ---------- Das Maul: die Maske der Vesper, daraus fällt, was die Requien bekommen ----------
  const Z0 = ZC - R + umfang(pfosten[NP][2], 80);   // Vorderseite des mittleren Pfostens
  { maske(lage(V(0, 82, Z0 + 0.6), 0, 0.05), 14.5, 0.5, 1, 1.25, 2, 1); graus.schlund((a, y, b) => V(b, 68.4 + y, Z0 + 8.4 + a), { h: 7.4, w: 3.9, tief: 6, vor: 0.8, rippen: 4, dick: 1.15 }); for (const [a, h] of [[-14, 92], [14, 92], [-15, 76], [15, 76], [-10, 101], [10, 101]]) stich(V(a * 0.86, h - (h - 82) * 0.1, Z0 + 1.2), V(a * 1.9, h + 3, Z0 + 1.4), V(0, 0, 1), 0.6, 1.6);
    // Blut aus dem Mund, über den Stamm, durch die Waage in den Trog
    const fall = (x, y0, y1, br, v0, v1) => graus.gewebe(S.blut, 6, 14, (u, v) => V(x + (u - 0.5) * br * (0.35 + 0.65 * Math.min(1, v * 6)) * (1 - 0.35 * v) * (1 + 0.16 * Math.sin(v * 31 + x)) + Math.sin(v * 9 + x) * 0.4, y0 + (y1 - y0) * v, v0 + (v1 - v0) * v + 0.25 * Math.sin(u * 11 + v * 7) + (1 - (u * 2 - 1) ** 2) * 0.35), (u, v) => 0.4 + 0.12 * Math.sin(u * 23));
    fall(0, 71.5, STEG + 1.4, 4.4, Z0 + 9.1, Z0 + 4.4); fall(-3, 70.5, STEG + 6, 1.3, Z0 + 8.6, Z0 + 1.6); fall(3.2, 71, STEG + 12, 1.1, Z0 + 8.6, Z0 + 1.4);
    B.rund(S.fels, 0, Z0 + 4.4, 5, 5.6, STEG, STEG + 1.3, { seiten: 14, ton: ton(0.4), deckel: false }); B.rund(S.blut, 0, Z0 + 4.4, 4.7, 4.7, STEG, STEG + 1.02, { seiten: 14, ton: ton(0.42) }); festeSaeule(welt, V(0, STEG + 0.6, Z0 + 4.4), 0.6, 5.2);   // das Becken
    for (const s of [-1, 1]) { bahn(V(s * 27, 118, Z0 + 8.6), 0, 6, 34); bahn(V(s * 58, 116, Z0 + 16), -s * 0.32, 5, 30); } }

  // ---------- Die Waage: runder Balkon, darüber der Balken, an dem jeder Zehnte hängt ----------
  { const { x, z, r } = WAAGE, y = STEG, N = 30, Q = (w, d, h) => [x + Math.cos(w) * d, h, z + Math.sin(w) * d], hinten = w => Math.sin(w) < -0.62, vorn = w => Math.abs(Math.atan2(Math.sin(w - Math.PI / 2), Math.cos(w - Math.PI / 2))) < 0.3;
    for (let i = 0; i < N; i++) { const a = -i / N * 6.283, b = -(i + 1) / N * 6.283; for (const [d0, d1] of [[0.01, 5.6], [5.6, 11.4], [11.4, r]]) { const t = zw(0.44, 0.56); B.flaeche(S.holz, [Q(a, d0, y), Q(a, d1, y), Q(b, d1, y), Q(b, d0, y)], ton(t)); } B.flaeche(S.holz, [Q(b, 0.01, y - 0.5), Q(b, r, y - 0.5), Q(a, r, y - 0.5), Q(a, 0.01, y - 0.5)], ton(0.28)); B.flaeche(S.holz, [Q(a, r, y - 0.5), Q(b, r, y - 0.5), Q(b, r, y), Q(a, r, y)], ton(0.42), 0.4);
      if (!hinten(a) && !hinten(b)) { B.balken(S.holz, V(...Q(a, r - 0.3, y)), V(...Q(a, r - 0.3, y + 1.15)), 0.15); if (!vorn(a) && !vorn(b)) for (const h of [0.56, 1.1]) B.balken(S.holz, V(...Q(a, r - 0.3, y + h)), V(...Q(b, r - 0.3, y + h)), 0.08); }
      if (i % 3 === 0) B.balken(S.holz, V(...Q(a, r - 1, y - 0.5)), V(x + Math.cos(a) * 5, y - 17, Z0 + 1.5), 0.7); }
    festeSaeule(welt, V(x, y - 0.25, z), 0.25, r); stege.push({ x, z, y, r });
    for (const s of [-1, 1]) { const p = V(x + s * 11.5, y, z + 9.6); laterne(p.x, y, p.z, 3); kerzen(V(x + s * 12.6, y, z - 1), 8, 1.4, 0, 1, 0.5); lichter.laterne(V(x + s * 12.6, y + 0.9, z - 1), 8, 1.3); }
    // Die Reihe: Sie stehen an, um gewogen zu werden. Dahinter kniet, wer schon weiß, dass es ihn trifft
    for (let k = 0; k < 10; k++) volk.dazu(V(-13.2 + k * 0.35 + zw(-0.2, 0.2), y, z - 11.5 + k * 1.15), Math.PI + 0.3 + zw(-0.25, 0.25), 0, zw(0.94, 1.06)); for (const [a, b, g] of [[6.6, -4.4, 2.6], [8.1, -3.2, 2.4], [9.4, -4.9, 2.2], [7.4, -6, 1.9], [10.6, 3.4, 0.4], [12.4, 2.6, 0.2], [-9.4, 8.2, -0.5]]) volk.dazu(V(x + a, y, z + b), g, Math.abs(g) > 1 ? 2 : 0, zw(0.94, 1.05));
    for (const [a, b, g] of [[9.8, -8.6, 1.5], [11.2, -7.4, 1.1], [10.2, -8.2, 0.9]]) B.kiste(S.holz, x + a, z + b, g, g, y, y + g, { dreh: zw(0, 1), ton: ton(0.42) }); for (const [a, b, q, t] of [[0, -6, 6.5, 1], [3, -1.6, 2.2, 0], [-4.4, -4, 2.8, 0], [-10.2, -2, 1.9, 0]]) graus.flecken.push([x + a, y + 0.02, z + b, q, t ? { art: 1 } : {}]);
    // Galgen: zwei Masten hinten, der Waagbalken quer darüber. Links die Schale mit Menschen, rechts die steinerne Maske als Gewicht
    const zb = z - 9.4, yb = y + 25; for (const s of [-1, 1]) { B.balken(S.holz, V(s * 7, y, zb), V(s * 1.6, yb + 1.6, zb), 1.1); B.balken(S.holz, V(s * 7, y, zb - 2.4), V(s * 1.6, yb + 1, zb - 1), 0.7); } B.balken(S.eisen, V(-2.4, yb + 1.2, zb), V(2.4, yb + 1.2, zb), 1.3);
    const ka = V(-24, yb - 2.4, zb + 5), kb = V(24, yb + 2.2, zb + 5); B.balken(S.holz, ka, kb, 1.2, 1.5); B.balken(S.eisen, V(0, yb - 0.1, zb - 1), V(0, yb - 0.1, zb + 6), 0.5); for (const u of [-0.6, -0.3, 0.3, 0.6]) B.balken(S.eisen, V(24 * u - 0.3, yb + 2.3 * u - 0.1, zb + 5), V(24 * u + 0.3, yb + 2.3 * u - 0.1, zb + 5), 1.4, 1.7);
    const ys = y - 3; for (const [dx, dz] of [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]]) B.rohr(S.strick, [V(ka.x, ka.y, ka.z), V(ka.x + dx, ys + 3.4, ka.z + dz)], 0.09, { seiten: 4 }); B.rund(S.holz, ka.x, ka.z, 4.2, 4.2, ys - 0.4, ys, { seiten: 14, ton: ton(0.42), deckel: true }); festeSaeule(welt, V(ka.x, ys - 0.2, ka.z), 0.2, 4.2);
    for (let k = 0; k < 14; k++) { const w = k / 14 * 6.283; B.balken(S.eisen, V(ka.x + Math.cos(w) * 3.9, ys, ka.z + Math.sin(w) * 3.9), V(ka.x + Math.cos(w) * 3.5, ys + 3.4, ka.z + Math.sin(w) * 3.5), 0.1, 0.1, { ton: ton(0.3) }); } for (const h of [1.7, 3.4]) B.rohr(S.eisen, Array.from({ length: 15 }, (_, k) => { const w = k / 14 * 6.283, d = 3.9 - h * 0.118; return V(ka.x + Math.cos(w) * d, ys + h, ka.z + Math.sin(w) * d); }), 0.08, { seiten: 4, ton: ton(0.3) });
    for (let k = 0; k < 9; k++) { const w = k * 2.4, d = 0.7 + 2.1 * Math.sqrt(k / 9); volk.dazu(V(ka.x + Math.cos(w) * d, ys, ka.z + Math.sin(w) * d), zw(0, 6.283), k % 3 === 0 ? 2 : 0, zw(0.94, 1.05)); volk.liste.at(-1).weich = 0; }
    B.rohr(S.strick, [kb, V(kb.x, y + 13, kb.z)], 0.16, { seiten: 5 }); maske(lage(V(kb.x, y + 8.4, kb.z), 0.3, 0.12, 0.1), 3.4, 0.5); B.rund(S.fels, kb.x, kb.z - 0.8, 2.4, 1.6, y + 5, y + 12.6, { seiten: 7, ton: ton(0.36) }); }

  // ---------- Käfige des Zehnts, auf Bohlen an den freien Stämmen ----------
  const uebung = KAEFIGE.map(([i, w], n) => { const [x, z, r] = platz[i], q = umfang(r, STEG), c = Math.cos(w), s = Math.sin(w), gier = Math.atan2(c, s), y = STEG + 4, m = new T.Matrix4().makeRotationY(gier).setPosition(x + c * (q + 3.4), y, z + s * (q + 3.4)), P = (a, h, v) => V(a, h, v).applyMatrix4(m), h = 2.5;
    B.quader(S.holz, m.clone().multiply(new T.Matrix4().makeTranslation(0, -0.2, 0)), 4, 0.2, 3.8, { fase: 0.06, ohne: '', ton: ton(0.46) }); festerQuader(welt, P(0, -0.2, 0), V(4, 0.2, 3.8), drehung(gier)); for (const a of [-3, 0, 3]) { B.balken(S.holz, P(a, -0.4, 3.2), P(a, -7, -3.4), 0.5); }
    // Galgen darüber, daran hing der Käfig
    B.balken(S.holz, P(-3.2, 0, -2.8), P(-3.2, 8.4, -2.8), 0.5); B.balken(S.holz, P(-3.2, 8, -2.8), P(1.4, 8.4, 0.4), 0.42); B.rohr(S.strick, [P(0.6, 8.3, -0.2), P(0, h + 1.3, 0)], 0.09, { seiten: 4 });
    for (const [a, v] of [[-3.4, 1], [3.4, 1]]) { kerzen(P(a, 0, v), 4, 0.3, Math.cos(gier), -Math.sin(gier), 1.3); } lichter.laterne(P(-3.3, 1.2, 1), 9, 1.2); graus.sack(P(2.9, 7.4, 2), 1.6, 2.2); B.balken(S.holz, P(2.9, 7.5, -3.4), P(2.9, 7.5, 2.5), 0.3);
    // Boden und Rückwand bleiben stehen, Dach und Gitter fliegen (eigenes Netz)
    B.quader(S.holz, m.clone().multiply(new T.Matrix4().makeTranslation(0, 0.12, 0)), 1.75, 0.12, 1.55, { fase: 0.04, ohne: '', ton: ton(0.36) }); for (const a of [-1.5, -0.75, 0, 0.75, 1.5]) B.balken(S.eisen, P(a, 0.2, -1.45), P(a, h, -1.45), 0.09);
    const b = new Bau({ feld: 1e6 }), g = new T.Group(); for (const a of [-1.6, -0.96, -0.32, 0.32, 0.96, 1.6]) b.balken(S.eisen, V(a, -h / 2, 1.45), V(a, h / 2, 1.45), 0.1); for (const f of [-1, 1]) for (const v of [-0.7, 0, 0.7]) b.balken(S.eisen, V(f * 1.62, -h / 2, v), V(f * 1.62, h / 2, v), 0.1); for (const e of [-h / 2 + 0.1, 0.1, h / 2]) { b.balken(S.eisen, V(-1.66, e, 1.45), V(1.66, e, 1.45), 0.13); for (const f of [-1, 1]) b.balken(S.eisen, V(f * 1.62, e, -1.45), V(f * 1.62, e, 1.45), 0.13); }
    b.turm(S.eisen, 0, 0, [[-1.75, -1.6], [-1.75, 1.6], [1.75, 1.6], [1.75, -1.6]], [[1, h / 2], [1, h / 2 + 0.12], [0.12, h / 2 + 1.1]], { ton: ton(0.42) }); b.backen(g); g.traverse(q => { q.matrixAutoUpdate = q === g; q.castShadow = false; }); const mitte = P(0, h / 2 + 0.24, 0); g.position.copy(mitte); g.rotation.y = gier; szene.add(g);
    return { p: mitte.clone(), netz: g, gier, liegt: P(0.35, 0.24, -0.2), steht: P(-0.75, 0.24, 0.1), nr: n }; });

  // ---------- Unten: was übrig blieb ----------
  for (let k = 0; k < 13; k++) { const w = (k - 6) * 0.15 + zw(-0.04, 0.04), d = zw(150, 166); graus.reste(Math.sin(w) * d, ZC - Math.cos(w) * d, zw(3, 6), 16); }
  for (const [m, n, a, b] of [[ORTE.trog, 5, 18, 40], [ORTE.west, 4, 12, 26], [ORTE.ost, 4, 12, 26]]) for (let k = 0; k < n; k++) { const w = k / n * 6.283 + zw(-0.5, 0.5), d = zw(a, b); graus.reste(m.x + Math.cos(w) * d, m.z + Math.sin(w) * d, zw(1.8, 4), 12); }
  graus.flecken.push([0, 0, WAAGE.z + 6, 17, { art: 1 }], [-9, 0, WAAGE.z + 14, 10, { art: 1 }], [10, 0, WAAGE.z + 12, 11, { art: 1 }]); for (const s of [-1, 0, 1]) graus.rinnsal(V(s * 8, 0, WAAGE.z + 16), V(s * 26, 0, -40 + Math.abs(s) * 12), 3.2);
  graus.tropfen.push([V(0, 73, Z0 + 9.6), 0.5, 0.09], [V(-24, STEG - 3.5, Z0 + 14), 0.8, 0.06], [V(4, STEG - 0.6, WAAGE.z + 6), 0.6, 0.07]);
  rundsteg(0, STEG, [0.7, 2.4], 9, [-Math.PI / 2, -Math.PI / 2 - 0.35, -Math.PI / 2 + 0.35]);

  volk.bauen(gruppe); graus.saeckeBauen(gruppe);
  B.backen(gruppe, { schatten: s => ![S.kerze, S.fenster, S.strick, S.leinen, S.dach].includes(s) }); H.backen(gruppe, s => s === S.rinde || s === S.seil);
  // Die Sonne steht hinter der Wand. Damit ihr Licht über den Kamm noch auf den Platz fällt, wirft die Wand selbst keinen Schatten
  gruppe.traverse(n => { if (n.isMesh && n.castShadow) n.geometry.boundingSphere || n.geometry.computeBoundingSphere(); if (n.isMesh && n.castShadow && n.geometry.boundingSphere.center.z < -78) { n.castShadow = false; n.layers.disable(1); } });
  lichter.bauen(gruppe);
  strahlenBauen(gruppe, [[-30, -20, 26], [22, 20, 34], [-60, 60, 22], [58, 40, 24], [6, 120, 26], [-24, 170, 20]]);
  staubBauen(gruppe);

  const kuppel = himmelBauen(szene);
  WELT.dunstOben.value = 30; WELT.dunstUnten.value = -22; WELT.weite.value = 440; WELT.nass.value = 0;
  WELT.tonSonne.value.set(1.08, 0.91, 0.76); WELT.tonSchatten.value.set(1.2, 1.03, 0.97);   // vor der Wand liegt alles im Schatten: der muss heller sein als anderswo
  if (grafik) {
    grafik.tagLicht(SONNE, { mitte: V(0, 60, 40), feld: 225, weit: 420, zahlen: WELT.lampenZahl });
    grafik.kamera.far = 1800; grafik.kamera.near = 0.1; grafik.kamera.updateProjectionMatrix();
  }
  const bild = (dt, kamera, fuss) => { WELT.zeit.value += dt; kuppel.position.copy(kamera.position); lichter.bild(kamera, fuss); volk.bild(kamera); };
  return { welt: 'naht', musik: 'naht', kreis: 16.5, ziel: WAAGE, ernte, sperre: [{ x: WAAGE.x, z: WAAGE.z, r: 24 }], verloren: 'Einer mehr für die Waage', szenen, gruppe, anker: [], staemme, bild, ORTE, STEG, uebung, stege, flecken: graus.flecken, tropfen: graus.tropfen, saecke: graus.saecke, leute: [[6.6, STEG, 191.4, 2.6], [-0.9, STEG, 191.9, -2.7], [-8.5, STEG, -97, 1.9]] };
}
