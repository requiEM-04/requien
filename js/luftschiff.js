// Luftschiffe: Hülle aus Segeltuch mit Patina-Streifen, darunter ein hölzerner Rumpf mit Deck, Reling und Leitwerk.
// Nur Bild, in Weltkoordinaten in den Baukasten; Längsachse x, Bug zeigt nach -x. Feste Formen legt die Karte an.
import * as T from 'drei';
import { toon } from './stoffe.js?v=v0.15';

const V = (x, y, z) => new T.Vector3(x, y, z);
export const segeltuch = () => toon('hell', { ton: true, muster: null });
const patina = () => toon('metall', { ton: true, muster: null });

// Fläche so herum, dass sie von der Mitte m weg zeigt
function aussen(B, stoff, p, ton, m) {
  const [a, b, c] = p, d = p.at(-1), u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], q = [0, 1, 2].map(i => p.reduce((s, e) => s + e[i], 0) / p.length - m[i]);
  B.flaeche(stoff, n[0] * q[0] + n[1] * q[1] + n[2] * q[2] < 0 ? [...p].reverse() : p, ton);
}

// Halbmesser der Hülle an der Stelle u (-1 Bug … 1 Heck): vorn rund, hinten schlanker
const bauch = u => Math.pow(Math.max(0, 1 - u * u), u < 0 ? 0.5 : 0.68);
const punkt = (o, u, w) => { const r = bauch(u); return [o.x + u * o.l, o.y + Math.cos(w) * r * o.r, o.z + Math.sin(w) * r * o.r]; };

// o: Mitte x/y/z, halbe Länge l, Radius r
export function huelleBauen(B, M, o, { laengs = 22, rund = 18, streifen = 3, dunkel = false } = {}) {
  const tuch = segeltuch(), gruen = patina(), us = Array.from({ length: laengs + 1 }, (_, i) => -Math.cos(i / laengs * Math.PI));
  B.anker = [o.x, o.z];
  for (let k = 0; k < rund; k++) {
    const w0 = k / rund * Math.PI * 2, w1 = (k + 1) / rund * Math.PI * 2, bunt = k % streifen === 0, t = (bunt ? 0.5 : dunkel ? 0.33 : 0.4) + (k % 2 ? 0.02 : 0);
    for (let i = 0; i < laengs; i++) aussen(B, bunt || i === 0 || i === laengs - 1 ? gruen : tuch, [punkt(o, us[i], w0), punkt(o, us[i + 1], w0), punkt(o, us[i + 1], w1), punkt(o, us[i], w1)], [t, t, t], [o.x + us[i] * o.l * 0.8, o.y, o.z]);
  }
  // Gurte um die Hülle
  for (const u of [-0.62, -0.2, 0.22, 0.6]) B.rohr(M.eisen, Array.from({ length: rund + 1 }, (_, k) => { const p = punkt({ ...o, r: o.r * 1.008 }, u, k / rund * Math.PI * 2); return V(...p); }), Math.min(0.09, o.r * 0.02), { seiten: 4 });
  // Bugkappe mit Dorn und Leitwerk am Heck
  B.balken(M.eisen, V(o.x - o.l * 0.99, o.y, o.z), V(o.x - o.l * 1.07, o.y, o.z), o.r * 0.06);
  const f = toon('dach', { ton: true, muster: null, beidseitig: true }), a = o.x + o.l * 0.6, e = o.x + o.l * 1.06, i = o.r * 0.42, h = o.r * 1.12;
  for (const [cy, cz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const P = (x, d) => [x, o.y + cy * d, o.z + cz * d];
    B.flaeche(f, [P(a, i), P(e - o.l * 0.12, h), P(e, h * 0.96), P(e, i * 0.5)], [0.5, 0.5, 0.5]);
    B.balken(M.eisen, V(...P(a, i * 1.4)), V(...P(e - o.l * 0.12, h)), o.r * 0.025); B.balken(M.eisen, V(...P(e, h * 0.96)), V(...P(e, 0)), o.r * 0.03);
  }
  B.anker = null;
}

// Rumpf: s = { x, y (Deckhöhe), z, l (halbe Länge), b (halbe Breite), t (Tiefe) }
export function rumpfBauen(B, M, s, { reling = true } = {}) {
  const N = 12, form = u => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), u < 0 ? 2.6 : 7)), 0.6), q = [[1, 0], [1.04, 0.24], [0.9, 0.62], [0.42, 0.95], [0.0, 1]];
  const us = Array.from({ length: N + 1 }, (_, i) => -1 + 2 * i / N), P = (u, k, v) => { const f = Math.max(0.06, form(u)), hub = u < -0.5 ? Math.pow((-u - 0.5) * 2, 2) * s.t * 0.4 : 0; return [s.x + u * s.l, s.y - q[k][1] * s.t + hub * q[k][1], s.z + v * q[k][0] * f * s.b]; };
  B.anker = [s.x, s.z];
  for (let i = 0; i < N; i++) for (const v of [-1, 1]) for (let k = 0; k < q.length - 1; k++) {
    const e = [P(us[i], k, v), P(us[i + 1], k, v), P(us[i + 1], k + 1, v), P(us[i], k + 1, v)], t = k === 0 ? 0.56 : 0.46 - k * 0.02;
    aussen(B, k === 1 ? patina() : M.holz, e, [t, t, t], [s.x + us[i] * s.l * 0.8, s.y - s.t * 0.3, s.z]);
  }
  for (const u of [-1, 1]) for (let k = 0; k < q.length - 1; k++) { const e = [P(u, k, -1), P(u, k, 1), P(u, k + 1, 1), P(u, k + 1, -1)]; aussen(B, M.holz, e, [0.48, 0.48, 0.48], [s.x, s.y - s.t * 0.3, s.z]); }
  // Deck und Rand
  for (let i = 0; i < N; i++) { B.flaeche(M.holz, [P(us[i], 0, 1), P(us[i + 1], 0, 1), P(us[i + 1], 0, -1), P(us[i], 0, -1)], [0.62, 0.6, 0.58]);
    for (const v of [-1, 1]) { const a = V(...P(us[i], 0, v)), b = V(...P(us[i + 1], 0, v)); a.y += 0.06; b.y += 0.06; B.balken(M.holz, a, b, 0.3, 0.14, { ton: [0.7, 0.66, 0.62] }); } }
  if (reling) {
    B.fein = true;
    for (const v of [-1, 1]) for (let i = 1; i < N; i++) { const a = P(us[i], 0, v); B.rund(M.eisen, a[0], a[2] - v * 0.08, 0.05, 0.04, s.y, s.y + 0.95, { seiten: 5 }); }
    B.fein = false;
  }
  // Bullaugen
  for (const v of [-1, 1]) for (let i = 2; i < N - 1; i += 2) { const a = P(us[i], 1, v), b = P(us[i], 2, v); B.kiste(M.glut, (a[0] + b[0]) / 2, (a[2] + b[2]) / 2, 0.62, 0.16, (a[1] + b[1]) / 2 - 0.3, (a[1] + b[1]) / 2 + 0.3, { ohne: '', fase: 0.05 }); }
  B.anker = null;
}
// Seile zwischen Rumpf und Hülle
export function takelBauen(B, M, s, o, n = 7) {
  for (const v of [-1, 1]) for (let i = 0; i < n; i++) {
    const u = -0.82 + 1.64 * i / (n - 1), x = s.x + u * s.l, uo = Math.max(-0.86, Math.min(0.86, (x + u * s.l * 0.25 - o.x) / o.l)), p = punkt(o, uo, Math.PI - v * 0.95);
    B.balken(M.eisen, V(x, s.y, s.z + v * s.b * 0.92 * (Math.abs(u) > 0.7 ? 0.8 : 1)), V(...p), 0.05);
  }
}
// fester Körper der Hülle (für festesNetz); die Dreiecke müssen nach außen zeigen, sonst steht man nie „am Boden“
export function huelleForm(o, laengs = 20, rund = 20) {
  const pos = []; for (let i = 0; i < laengs; i++) { const a = -Math.cos(i / laengs * Math.PI), b = -Math.cos((i + 1) / laengs * Math.PI); for (let k = 0; k < rund; k++) { const w0 = k / rund * Math.PI * 2, w1 = (k + 1) / rund * Math.PI * 2, A = punkt(o, a, w0), C = punkt(o, b, w0), D = punkt(o, b, w1), E = punkt(o, a, w1); pos.push(...A, ...D, ...C, ...A, ...E, ...D); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return g;
}
// Höhe der Hülle über (x, z) oder null
export function huelleOben(o, x, z) { const u = (x - o.x) / o.l; if (Math.abs(u) >= 1) return null; const r = bauch(u) * o.r, d = z - o.z; return Math.abs(d) < r ? o.y + Math.sqrt(r * r - d * d) : null; }
