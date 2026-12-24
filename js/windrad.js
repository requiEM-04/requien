// Das große Windrad der Sturmklamm: ein Ring ohne Nabe, durch dessen Auge der Windstrom führt. Zwölf Blätter aus Segeltuch und
// Patina-Blech, außen ein Kranz, innen ein fester Ring mit Lampen, gehalten von zwei Pfeilern. Es dreht sich träge; ist das Viertel
// geweckt (halbe Splitter, funde.js), läuft es an und seine Lichter brennen.
import * as T from 'drei';
import { Bau } from './baukasten.js?v=v0.15';
import { toon, glut } from './stoffe.js?v=v0.15';
import { hoefeBauen } from './lichter.js?v=v0.15';
import { PALETTE } from './farben.js?v=v0.15';

const V = (x, y, z) => new T.Vector3(x, y, z);
export function windradBauen(gruppe, M, { p, gier, r = 24, auge = 6.6 }) {
  const fest = new T.Group(); fest.position.copy(p); fest.rotation.y = gier; gruppe.add(fest);
  const dreh = new T.Group(); fest.add(dreh);
  const legen = (B, g) => { B.backen(g, { schatten: () => false }); for (const n of g.children) { n.layers.disable(1); n.receiveShadow = false; } };
  const kreis = (rr, z, n = 48) => Array.from({ length: n + 1 }, (_, i) => V(Math.cos(i / n * Math.PI * 2) * rr, Math.sin(i / n * Math.PI * 2) * rr, z));
  // ---------- drehender Teil ----------
  const D = new Bau({ feld: 5000 }), tuch = toon('hell', { ton: true, muster: null, beidseitig: true }), blech = toon('metall', { ton: true, muster: null, beidseitig: true });
  for (const z of [-0.7, 0.7]) { D.rohr(M.metall, kreis(r, z, 60), 0.34, { seiten: 6, ton: [0.6, 0.6, 0.6] }); D.rohr(M.eisen, kreis(auge + 1.3, z, 36), 0.24, { seiten: 6 }); }
  D.rohr(M.eisen, kreis(r * 0.66, 0, 48), 0.12, { seiten: 5 });
  const N = 12;
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), Q = (rr, quer, z) => [c * rr - s * quer, s * rr + c * quer, z], q = (rr, quer, z) => V(...Q(rr, quer, z));
    D.balken(M.eisen, q(auge + 1.2, 0, 0), q(r, 0, 0), 0.36, 0.36, { fase: 0.05 });
    for (const z of [-0.7, 0.7]) D.balken(M.eisen, q(r * 0.66, 0, 0), q(r, 0, z), 0.14);
    // Blatt: vier Bahnen, zur Hinterkante hin verdreht, außen breiter
    const st = i % 3 === 0 ? blech : tuch, K = 4, ri = auge + 2.6, ra = r - 1.4;
    for (let k = 0; k < K; k++) {
      const r0 = ri + (ra - ri) * k / K, r1 = ri + (ra - ri) * (k + 1) / K, w = x => 1.5 + (x - ri) / (ra - ri) * 3.3, t = st === blech ? 0.5 : k % 2 ? 0.42 : 0.37;
      D.flaeche(st, [Q(r0, 0.1, 0.1), Q(r1, 0.1, 0.1), Q(r1, w(r1), 1.5), Q(r0, w(r0), 1.1)], [t, t, t]);
      D.balken(M.holz, q(r1, 0.05, 0.08), q(r1, w(r1), 1.5), 0.1);
    }
    D.balken(M.holz, q(ri, 1.5, 1.1), q(ra, 4.8, 1.5), 0.12);
    // Laternen auf dem Kranz
    const m = a + Math.PI / N; D.kiste(M.eisen, Math.cos(m) * r, 0, 0.5, 2.0, Math.sin(m) * r - 0.25, Math.sin(m) * r + 0.25, { ohne: '', fase: 0.06 });
  }
  legen(D, dreh);
  // ---------- fester Teil: Ring um das Auge, Arme zu den Pfeilern ----------
  const F = new Bau({ feld: 5000 });
  for (const z of [-1.6, 1.6]) F.rohr(M.metall, kreis(auge, z, 40), 0.3, { seiten: 6, ton: [0.62, 0.62, 0.62] });
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, x = Math.cos(a) * auge, y = Math.sin(a) * auge; F.balken(M.metall, V(x, y, -1.6), V(x, y, 1.6), 0.5, 0.24, { ton: [0.55, 0.55, 0.55] }); }
  for (const s of [-1, 1]) for (const [y0, y1] of [[1.6, 3.4], [-1.6, -5.4]]) {
    F.balken(M.eisen, V(s * auge * 0.96, y0, -1.9), V(s * (r + 3.4), y1, -3.2), 0.5, 0.7, { fase: 0.08 });
    F.balken(M.eisen, V(s * auge * 0.96, y0, -1.9), V(s * (r + 3.4), y1 * -0.4, -3.2), 0.18);
  }
  legen(F, fest);
  // ---------- Lichter: erst zu sehen, wenn das Rad läuft ----------
  const L = new Bau({ feld: 5000 }), an = new T.Group(), kranz = new T.Group(), hell = glut(PALETTE.lampe[0], 1.6);
  for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * Math.PI * 2; for (const z of [-1.02, 1.02]) L.kiste(hell, Math.cos(a) * r, z, 0.7, 0.12, Math.sin(a) * r - 0.35, Math.sin(a) * r + 0.35, { ohne: '', fase: 0.04 }); }
  legen(L, kranz); dreh.add(kranz);
  fest.updateMatrixWorld(true);
  const hoefe = hoefeBauen(an, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return { p: V(Math.cos(a) * auge, Math.sin(a) * auge, 1.9).applyMatrix4(fest.matrixWorld), r: 2.4, farbe: PALETTE.lampe[0], kraft: 0.9 }; }));
  hoefe.visible = false; kranz.visible = false; gruppe.add(an);
  let ziel = 0.10, tempo = 0.10;
  return {
    brennt: false,
    an(sofort) { this.brennt = true; ziel = 0.62; if (sofort) tempo = ziel; hoefe.visible = kranz.visible = true; },
    bild(dt) { tempo += (ziel - tempo) * Math.min(1, dt * 0.35); dreh.rotation.z -= tempo * dt; },
  };
}
