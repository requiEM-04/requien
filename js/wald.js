// Die Welt von REQUIEN in einem Stück: im Süden die Siedlung der Jäger in den Kronen, davor der Ausguck, im Westen und Osten je
// eine Lichtung mit einem kleineren Requiem, in der Mitte die große Lichtung. Namen stehen in namen.js, der Ablauf in kampf.js.
// Jeder Stamm ist ein fester Zylinder, die Seile (zweiseil.js) greifen überall; dafür gibt es hier keine Ankerpunkte.
// Der Wald gehört einem Orden: In hohlen Stämmen setzt er seine Toten bei. Davor stehen Kerzen, darüber wachen Heiligenmasken.
// Wenige Zeichenaufrufe: alles, was steht, wird je Stoff und Feld zu einem Netz gebacken (Haufen).
import * as T from 'drei';
import { festerBoden, festeSaeule, festerQuader } from './physik.js?v=r0.1';
import { PALETTE } from './farben.js?v=r0.1';
import { MOND, WELT, toon, glut } from './stoffe.js?v=r0.1';
import { Bau, vieleck } from './baukasten.js?v=r0.1';
import { Lichter } from './lichter.js?v=r0.1';
import { himmelBauen } from './himmel.js?v=r0.1';
import { NAMEN } from './namen.js?v=r0.1';

export { Zweiseil as Seile } from './zweiseil.js?v=r0.1';
export { Kampf } from './kampf.js?v=r0.1';
export { KampfTouch as Finger } from './kampftouch.js?v=r0.1';

// Orte: Haltepunkte (p Lage, blick Blickrichtung) und Lichtungen (Mitte der kleineren Gegner)
export const ORTE = {
  siedlung: { p: new T.Vector3(-1, 26.12, 119.6), blick: 0 },
  ausguck: { p: new T.Vector3(0, 26.12, 60), blick: 0 },
  hochsitz: { p: new T.Vector3(48, 22.12, 53.4), blick: -0.62 },
  west: new T.Vector3(-66, 0, 40), ost: new T.Vector3(72, 0, 16), mitte: new T.Vector3(0, 0, -6),
  uebung: [new T.Vector3(-6, 30.5, 92), new T.Vector3(6.5, 31.5, 84)],
};
export const START = ORTE.siedlung.p, START_BLICK = ORTE.siedlung.blick;
export const STAUB = PALETTE.laub[1];
export const RAND = 152;          // m um die Mitte: dahinter trägt der Wind zurück (kampf.js)

const V = (x, y, z) => new T.Vector3(x, y, z);
const HOEHE = 104;

// Sammelt fertige Dreiecke mit weichen Normalen je Stoff und Feld
class Haufen {
  constructor(feld = 80) { this.feld = feld; this.je = new Map(); }
  dazu(stoff, x, z, { pos, nor, ton, uv, idx }) {
    const k = stoff.id + '|' + Math.floor(x / this.feld) + '|' + Math.floor(z / this.feld);
    let s = this.je.get(k); if (!s) this.je.set(k, s = { stoff, pos: [], nor: [], ton: [], uv: [], idx: [] });
    const ab = s.pos.length / 3;
    for (const [a, b] of [[s.pos, pos], [s.nor, nor], [s.ton, ton], [s.uv, uv]]) for (const w of b) a.push(w);
    for (const i of idx) s.idx.push(ab + i);
  }
  backen(gruppe, schatten = () => true) {
    for (const s of this.je.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(s.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(s.nor, 3));
      g.setAttribute('ton', new T.Float32BufferAttribute(s.ton, 4)); g.setAttribute('uv', new T.Float32BufferAttribute(s.uv, 2)); g.setIndex(s.idx);
      g.computeBoundingSphere();
      const m = new T.Mesh(g, s.stoff); m.receiveShadow = true; m.castShadow = schatten(s.stoff); if (m.castShadow) m.layers.enable(1); m.matrixAutoUpdate = false; gruppe.add(m);
    }
    this.je.clear();
  }
}

export function gelaendeBauen(szene, welt, { grafik, stufe } = {}) {
  const gruppe = new T.Group(); szene.add(gruppe);
  let saat = 77; const rnd = () => (saat = (saat * 16807) % 2147483647) / 2147483647, zw = (a, b) => a + rnd() * (b - a);
  const H = new Haufen(), B = new Bau({ feld: 90 }), lichter = new Lichter();
  const S = { rinde: toon('rinde', { ton: true, muster: 'rinde' }), laub: toon('laub', { ton: true, muster: null }), boden: toon('laub', { ton: true, muster: null, lage: 2 }), holz: toon('holz', { ton: true }), eisen: toon('eisen', { ton: true }), metall: toon('metall', { ton: true }), stein: toon('stein2', { ton: true }),
    kerze: glut(PALETTE.lampe[0], 1.5), fenster: glut(PALETTE.lampe[1], 1.02), pilz: glut('#8FC4F2', 0.72), dunkel: toon('rinde', { ton: true, muster: null }) };
  const staemme = [];

  // ---------- Stämme ----------
  // Rippen im Umriss, unten Brettwurzeln, nach oben schlanker. loch = Winkel einer Höhlung am Fuß (Beisetzung)
  const stamm = (x, z, r, { seg = 28, hoehe = HOEHE, oben = 0.62, stufen = [0, 0.7, 1.8, 3.6, 6.5, 11, 19, 32, 50, 72, 1e9], fest = true, ton = null, loch = null } = {}) => {
    const pos = [], nor = [], tn = [], uv = [], idx = [], n = 5 + Math.floor(rnd() * 4), f1 = zw(0, 6.3), f2 = zw(0, 6.3), dreh = zw(-0.012, 0.012), hell = ton ?? zw(0.42, 0.56), schief = [zw(-1.4, 1.4), zw(-1.4, 1.4)];
    const R = (w, y) => {
      const u = 1 - (1 - oben) * Math.min(1, y / hoehe), fl = Math.exp(-y / 3.4), wt = w + y * dreh;
      let q = u * (1 + 0.045 * Math.sin(wt * n * 2 + f2) + 0.03 * Math.sin(wt * 3 + f1)) + fl * (0.26 + 0.5 * Math.max(0, Math.cos(wt * n + f1)) ** 2);
      if (loch != null) { const d = Math.atan2(Math.sin(w - loch), Math.cos(w - loch)), k = Math.max(0, 1 - (d / 0.42) ** 2) * Math.max(0, 1 - (Math.max(0, y - 2.5) / 4.2) ** 2); q *= 1 - 0.55 * Math.min(1, k * 2.4); }
      return q * r;
    };
    const ys = stufen.map(y => Math.min(y, hoehe));
    const P = (i, y) => { const w = i / seg * Math.PI * 2, q = R(w, y), k = (y / hoehe) ** 2; return [x + Math.cos(w) * q + schief[0] * k, y, z + Math.sin(w) * q + schief[1] * k]; };
    ys.forEach((y, j) => { for (let i = 0; i <= seg; i++) {
      const p = P(i, y), a = P(i + 0.25, y), b = P(i - 0.25, y), o = P(i, y + 0.4), u = P(i, Math.max(0, y - 0.4)), t = [a[0] - b[0], 0, a[2] - b[2]], s = [o[0] - u[0], o[1] - u[1], o[2] - u[2]];
      const nx = s[1] * t[2] - s[2] * t[1], ny = s[2] * t[0] - s[0] * t[2], nz = s[0] * t[1] - s[1] * t[0], l = Math.hypot(nx, ny, nz) || 1;
      pos.push(...p); nor.push(nx / l, ny / l, nz / l); uv.push(i / seg * Math.PI * 2 * r, y);
      const w = i / seg * Math.PI * 2, tief = loch != null && Math.abs(Math.atan2(Math.sin(w - loch), Math.cos(w - loch))) < 0.3 && y < 5 ? 0.35 : 1, k = hell * (0.86 + 0.2 * Math.min(1, y / 40)) * tief; tn.push(k, k * 0.98, k * 1.03, 0);
    } });
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    H.dazu(S.rinde, x, z, { pos, nor, ton: tn, uv, idx });
    if (fest) { festeSaeule(welt, V(x, hoehe / 2, z), hoehe / 2, r * 0.97); festeSaeule(welt, V(x, 1.4, z), 1.4, r * 1.32); staemme.push({ x, z, r }); }
  };
  // Ast: gebogenes Rohr, verjüngt; gibt die Spitze zurück
  const ast = (a, richtung, len, r, steig, stoff = S.dunkel) => {
    const p = []; for (let i = 0; i <= 4; i++) { const u = i / 4; p.push(V(a.x + richtung.x * len * u, a.y + steig * len * (u * 0.5 + u * u * 0.6), a.z + richtung.z * len * u)); }
    const seg = 7, pos = [], nor = [], tn = [], uv = [], idx = [];
    p.forEach((q, j) => { const d = V().subVectors(p[Math.min(4, j + 1)], p[Math.max(0, j - 1)]).normalize(), s = V(-richtung.z, 0, richtung.x), h = V().crossVectors(s, d), rr = r * (1 - 0.78 * j / 4);
      for (let i = 0; i <= seg; i++) { const w = i / seg * Math.PI * 2, c = Math.cos(w), t = Math.sin(w), n = V().addScaledVector(s, c).addScaledVector(h, t); pos.push(q.x + n.x * rr, q.y + n.y * rr, q.z + n.z * rr); nor.push(n.x, n.y, n.z); tn.push(0.46, 0.45, 0.48, 0); uv.push(w * r, j * len / 4); } });
    for (let j = 0; j < 4; j++) for (let i = 0; i < seg; i++) { const q = j * (seg + 1) + i, b = q + seg + 1; idx.push(q, q + 1, b, b, q + 1, b + 1); }
    H.dazu(stoff, a.x, a.z, { pos, nor, ton: tn, uv, idx }); return p;
  };
  // Laubballen: gebeulte Kugel, unten flacher
  const kugel = new T.IcosahedronGeometry(1, 2), kp = kugel.attributes.position;
  const kEcken = new Map(), kPos = [], kIdx = []; for (let i = 0; i < kp.count; i++) { const k = [kp.getX(i), kp.getY(i), kp.getZ(i)].map(v => v.toFixed(4)).join(); if (!kEcken.has(k)) { kEcken.set(k, kPos.length); kPos.push([kp.getX(i), kp.getY(i), kp.getZ(i)]); } kIdx.push(kEcken.get(k)); }
  const ballen = (x, y, z, r, hell = zw(0.34, 0.5), flach = 0.6) => {
    const pos = [], nor = [], tn = [], uv = [], a = zw(0, 9), b = zw(0, 9);
    for (const [u, v, w] of kPos) { const q = r * (1 + 0.2 * Math.sin(u * 4.1 + a) * Math.sin(w * 4.7 + b) + 0.12 * Math.sin(v * 7 + a) + 0.1 * Math.sin((u + w) * 9 + b)), f = v < 0 ? flach * 0.5 : flach;
      pos.push(x + u * q, y + v * q * f, z + w * q); const l = Math.hypot(u, v * 1.7, w); nor.push(u / l, v * 1.7 / l, w / l); const k = hell * (0.75 + 0.25 * v); tn.push(k, k, k, 0); uv.push(0, 0); }
    H.dazu(S.laub, x, z, { pos, nor, ton: tn, uv, idx: kIdx });
  };

  // Innere Bäume: sechs um die Lichtung, dazwischen Platz für den Riesen. Vorn (Süden) der Baum mit dem Ausguck
  const platz = [];
  for (const [w, d, r] of [[0.62, 40, 5.0], [1.42, 46, 5.6], [2.36, 38, 4.7], [3.42, 43, 5.4], [4.36, 38, 5.0], [5.28, 45, 5.7]]) platz.push([Math.sin(w) * d, Math.cos(w) * d, r]);
  platz.push([0, 70, 5.8]);                                                   // 6: Ausguck
  platz.push([-17, 101, 4.8], [16, 105, 5.0], [-1, 130, 5.2]);                 // 7 bis 9: Siedlung
  platz.push([53, 60, 5.0]);                                                  // 10: Hochsitz im Osten
  const FEST = platz.length, LICHT = [[ORTE.west, 25], [ORTE.ost, 25]];
  const grab = new Map([[1, 1], [3, 1], [5, 1]]);
  platz.forEach(([x, z, r], i) => stamm(x, z, r, { loch: grab.has(i) ? Math.atan2(-z, -x) : null }));
  for (let v = 0; v < 4200 && platz.length < 76; v++) {
    const w = zw(0, 6.283), d = 60 + 98 * Math.sqrt(rnd()), x = Math.sin(w) * d, z = Math.cos(w) * d, r = zw(4.2, 6.3);
    if (Math.abs(x) < 13 && z > 40 && z < 122) continue;
    if (Math.hypot(x, z - 110) < 34 || LICHT.some(([m, f]) => Math.hypot(x - m.x, z - m.z) < f + r)) continue;
    if (platz.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + r + 11.5)) continue;
    platz.push([x, z, r]); stamm(x, z, r, { seg: 22 });
  }
  // dahinter Stämme nur als Bild, der Dunst nimmt sie
  for (let i = 0; i < 120; i++) { const w = i / 120 * 6.283 + zw(-0.02, 0.02), d = zw(168, 262); stamm(Math.sin(w) * d, Math.cos(w) * d, zw(4.5, 7), { seg: 9, stufen: [0, 3, 10, 1e9], fest: false, ton: 0.42 }); }

  // Äste und Dach: über der Lichtung bleibt ein Loch, durch das der Mond fällt
  platz.forEach(([x, z, r], i) => {
    const innen = i < FEST, n = innen ? 5 : 3, w0 = zw(0, 6.3);
    for (let k = 0; k < n; k++) {
      const w = w0 + k / n * 6.283 + zw(-0.4, 0.4), y = zw(46, 82), l = zw(13, 24), d = V(Math.cos(w), 0, Math.sin(w)), p = ast(V(x + d.x * r * 0.5, y, z + d.z * r * 0.5), d, l, zw(0.9, 1.5), zw(0.1, 0.5));
      const e = p[4]; ballen(e.x, e.y + 1.5, e.z, zw(6, 9.5)); if (rnd() < 0.7) ballen(p[3].x + zw(-5, 5), p[3].y + 3, p[3].z + zw(-5, 5), zw(4.5, 7));
      if (innen && rnd() < 0.6) { const h = zw(5, 13); B.rohr(S.dunkel, [V(p[2].x, p[2].y, p[2].z), V(p[2].x + 0.5, p[2].y - h * 0.5, p[2].z + 0.3), V(p[2].x, p[2].y - h, p[2].z)], 0.11, { seiten: 4 }); }
    }
    ballen(x, HOEHE - 7, z, zw(12, 16), 0.32, 0.5);
    // Pilzstufen: kühles Leuchten gibt den Stämmen Höhe und Rundung
    if (i < 44) for (let k = 0, w = zw(0, 6.3), y = zw(5, 20); k < (innen ? 9 : 5); k++, y += zw(1.2, 6), w += zw(-0.5, 0.7)) {
      const q = r * (1 - 0.38 * y / HOEHE) + 0.02, c = Math.cos(w), s = Math.sin(w), g = zw(0.45, 1.15);
      B.turm(S.stein, x + c * q, z + s * q, vieleck(9, g), [[0.35, y - g * 0.34], [1, y - 0.03], [0.9, y + 0.1]], { ton: [0.5, 0.52, 0.56] });
      B.turm(S.pilz, x + c * q, z + s * q, vieleck(9, g * 0.94), [[0.4, y - g * 0.36], [1, y - 0.055]], { deckel: false });
    }
  });

  // ---------- Boden ----------
  festerBoden(welt, 0);
  { const R = [0, 6, 12, 18, 25, 33, 42, 52, 64, 78, 95, 118, 150, 200, 280], N = 40, pos = [], nor = [], tn = [], uv = [], idx = [];
    R.forEach((d, j) => { for (let i = 0; i <= N; i++) { const w = (i % N) / N * 6.283, x = Math.sin(w) * d, z = Math.cos(w) * d, weg = Math.sin(x * 0.11 + 1) * Math.cos(z * 0.09) * 0.5 + Math.sin(x * 0.31 + z * 0.23) * 0.3, k = 0.42 + 0.09 * weg; pos.push(x, 0, z); nor.push(0, 1, 0); tn.push(k * 1.02, k, k, 0); uv.push(0, 0); } });
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    H.dazu(S.boden, 0, 0, { pos, nor, ton: tn, uv, idx }); }
  const frei = (x, z, ab = 1.5) => !platz.some(([a, b, c]) => Math.hypot(a - x, b - z) < c * 1.35 + ab);
  // Moospolster, Grasbüschel, Farne, Steine
  for (let i = 0; i < 150; i++) { const w = zw(0, 6.283), d = 14 + 118 * Math.sqrt(rnd()), x = Math.sin(w) * d, z = Math.cos(w) * d; ballen(x, 0, z, zw(0.8, 2.6), zw(0.36, 0.52), 0.24); }
  const halm = (x, z, g, art) => { const n = art ? 7 : 5, pos = [], nor = [], tn = [], uv = [], idx = [];
    for (let i = 0; i < n; i++) { const w = i / n * 6.283 + rnd(), c = Math.cos(w), s = Math.sin(w), l = g * zw(0.7, 1.1), h = l * (art ? 0.55 : 1), a = art ? l * 0.9 : l * 0.4, b = g * (art ? 0.13 : 0.05), o = pos.length / 3, k = zw(0.42, 0.62);
      pos.push(x - s * b, 0, z + c * b, x + s * b, 0, z - c * b, x + c * a * 0.55 - s * b, h, z + s * a * 0.55 + c * b, x + c * a * 0.55 + s * b, h, z + s * a * 0.55 - c * b, x + c * a * 1.2, h * (art ? 0.62 : 1.3), z + s * a * 1.2);
      for (let q = 0; q < 5; q++) { nor.push(c * 0.3, 0.9, s * 0.3); const f = q < 2 ? k * 0.6 : k; tn.push(f, f, f, 0); uv.push(0, 0); } idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
    H.dazu(S.gras, x, z, { pos, nor, ton: tn, uv, idx }); };
  S.gras = toon('laub', { ton: true, muster: null, beidseitig: true });
  S.gras.maskNode = T.TSL.positionWorld.sub(T.TSL.cameraPosition).length().greaterThan(3.2);   // kein Halm direkt vor der Kamera
  for (let i = 0; i < 760; i++) { const w = zw(0, 6.283), d = 5 + 118 * Math.sqrt(rnd()), x = Math.sin(w) * d, z = Math.cos(w) * d; if (frei(x, z, 0)) halm(x, z, i % 3 ? zw(0.35, 0.8) : zw(1, 1.9), i % 3 === 0); }

  // ---------- Spuren des Ordens ----------
  // Heiligenmaske: ovales, stilles Gesicht mit geschlossenen Augen, verwittert, mit einem Riss. m = Lage, r = halbe Breite
  const maske = (m, r, hell = 0.62, riss = 1) => {
    const N = 16, M = 20, pos = [], nor = [], tn = [], uv = [], idx = [], g = (x, c, b) => Math.exp(-(((x - c) / b) ** 2));
    const tiefe = (u, v) => { const d = Math.min(1, u * u + v * v), a = Math.abs(u);
      return 0.62 * Math.sqrt(1 - d) + 0.2 * g(u, 0, 0.1) * g(v, -0.02, 0.24) + 0.1 * g(v, 0.27, 0.07) * g(a, 0.36, 0.26) - 0.17 * g(a, 0.37, 0.17) * g(v, 0.12, 0.09) + 0.07 * g(a, 0.37, 0.15) * g(v, 0.08, 0.05) + 0.07 * g(u, 0, 0.17) * g(v, -0.44, 0.045) - 0.05 * g(u, 0, 0.2) * g(v, -0.5, 0.025) + 0.05 * g(v, 0.62, 0.05); };
    const P = (i, j) => { const w = i / N * 6.283, q = j / M, u = Math.cos(w) * q, v = Math.sin(w) * q; return [u, v, V(u * r * (v < 0 ? 1 - 0.32 * v * v : 1), v * r * 1.42, tiefe(u, v) * r)]; };
    const n3 = new T.Matrix3().getNormalMatrix(m);
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N * 2; i++) {
      const [u, v, p] = P(i / 2, j), a = P(i / 2 + 0.3, Math.max(0.6, j))[2].sub(P(i / 2 - 0.3, Math.max(0.6, j))[2]), b = P(i / 2, j + 0.3)[2].sub(P(i / 2, j - 0.3)[2]), n = V().crossVectors(b, a).normalize(); if (n.z < 0) n.negate();
      const sp = Math.abs(u - 0.22 - 0.1 * Math.sin(v * 9) - v * 0.18) < 0.022 && v > -0.1, au = g(Math.abs(u), 0.37, 0.16) * g(v, 0.055, 0.022), mu = g(u, 0, 0.17) * g(v, -0.47, 0.02), k = hell * (sp && riss ? 0.35 : 1) * (1 - 0.7 * au) * (1 - 0.65 * mu) * (j === M ? 0.6 : 1) * (0.92 + 0.08 * Math.sin(u * 13 + v * 17));
      p.applyMatrix4(m); n.applyMatrix3(n3).normalize(); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); tn.push(k, k, k * 1.02, 0); uv.push(0, 0);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N * 2; i++) { const a = j * (N * 2 + 1) + i, b = a + N * 2 + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    H.dazu(S.maske, m.elements[12], m.elements[14], { pos, nor, ton: tn, uv, idx });
  };
  S.dach = toon('metall', { ton: true, muster: 'ziegel' });
  S.tuch = toon('stein3', { ton: true, muster: null, beidseitig: true });
  S.maske = toon('hell', { ton: true, muster: null, beidseitig: true });
  const lage = (p, gier, neig = 0, roll = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(neig, gier, roll, 'YXZ')).setPosition(p.x, p.y, p.z);
  // drei große, umgestürzte Masken am Rand der Lichtung, halb im Moos
  for (const [x, z, r, g, n, q] of [[-28, 15, 3.4, 1.9, -0.55, 0.3], [30, -13, 2.7, -1.1, -0.9, -0.5], [13, -57, 4, 0.1, -0.35, 0.22]]) { maske(lage(V(x, r * 0.5, z), g, n, q), r, 0.5); festeSaeule(welt, V(x, r * 0.5, z), r * 0.6, r * 0.8); ballen(x + 1.6, 0, z + 1, r * 0.8, 0.45, 0.4); ballen(x - 2, 0, z - 0.6, r * 0.6, 0.4, 0.4); }
  // Beisetzungsbäume: Kerzen im Hohlraum, davor darüber eine große Maske und eine Schnur mit Gebetstüchern
  for (const i of grab.keys()) {
    const [x, z, r] = platz[i], l = Math.hypot(x, z), nx = -x / l, nz = -z / l, tx = -nz, tz = nx, P = (a, y, b) => V(x + nx * (r + a) + tx * b, y, z + nz * (r + a) + tz * b);
    for (let k = -4; k <= 4; k++) { const q = P(1.3 + Math.abs(k) * 0.12 + zw(-0.3, 0.3), 0, k * 0.62), h = zw(0.18, 0.62); B.rund(S.stein, q.x, q.z, 0.09, 0.08, 0, h, { seiten: 6, ton: [0.72, 0.7, 0.66] }); B.turm(S.kerze, q.x, q.z, vieleck(4, 0.05), [[1, h], [1.1, h + 0.07], [0.05, h + 0.24]], {}); }
    lichter.laterne(P(1.8, 1.1, 0), 10, 1.9);
    { const gier = Math.atan2(nx, nz); maske(lage(P(0.5, 8.4, 0), gier, 0.14), 1.55, 0.6); for (const s of [-1, 1]) maske(lage(P(0.35, 6.4, s * 2.9), gier + s * 0.45, 0.1, s * 0.12), 0.72, 0.56, 0); }
    const seil = []; for (let k = 0; k <= 10; k++) { const u = k / 10; seil.push(P(1.2 - 1.6 * (u - 0.5) ** 2, 11.6 - 1.5 * 4 * u * (1 - u) * 0.6, (u - 0.5) * 8)); }
    B.rohr(S.eisen, seil, 0.04, { seiten: 4 });
    for (let k = 1; k < 10; k++) { const p = seil[k], l = zw(0.9, 1.7), t = zw(0.42, 0.6), q = (u, y) => [p.x + tx * u, y, p.z + tz * u]; B.flaeche(S.tuch, [q(-0.24, p.y), q(0.24, p.y), q(0.2, p.y - l), q(0, p.y - l - 0.25), q(-0.2, p.y - l)], [t, t, t]); }
  }
  // ---------- Bauten der Jäger ----------
  const laterne = (x, y, z, h = 2.5) => { B.kiste(S.holz, x, z, 0.2, 0.2, y, y + h, { fase: 0.04 }); B.kiste(S.kerze, x, z, 0.3, 0.3, y + h, y + h + 0.42, { fase: 0.05, ohne: '' }); B.turm(S.eisen, x, z, vieleck(4, 0.36), [[1, y + h + 0.42], [0.1, y + h + 0.75]], {}); lichter.laterne(V(x, y + h + 0.2, z), 9, 1.2); };
  // Bohlen rund um einen Stamm, Streben darunter, Laternen in den Winkeln lampen
  const rundsteg = (i, y, lampen, tief = 4.4) => { const [x, z, r] = platz[i], ri = r * 0.9, ra = r + tief, N = 18;
    for (let i = 0; i < N; i++) { const a = -i / N * 6.283, b = -(i + 0.94) / N * 6.283, Q = (w, d, h) => [x + Math.cos(w) * d, h, z + Math.sin(w) * d], t = [0.5, 0.5, 0.5].map(v => v * zw(0.88, 1.1));
      B.flaeche(S.holz, [Q(a, ri, y), Q(a, ra, y), Q(b, ra, y), Q(b, ri, y)], t); B.flaeche(S.holz, [Q(b, ri, y - 0.3), Q(b, ra, y - 0.3), Q(a, ra, y - 0.3), Q(a, ri, y - 0.3)], [0.4, 0.4, 0.42]); B.flaeche(S.holz, [Q(a, ra, y - 0.3), Q(b, ra, y - 0.3), Q(b, ra, y), Q(a, ra, y)], t, 0.6);
      if (i % 3 === 0) B.balken(S.holz, V(...Q(a, ra - 0.5, y - 0.3)), V(...Q(a, ri, y - 5)), 0.34); }
    festeSaeule(welt, V(x, y - 0.15, z), 0.15, ra);
    for (const w of lampen) laterne(x + Math.cos(w) * (ra - 0.5), y, z + Math.sin(w) * (ra - 0.5)); return ra; };
  // Hängebrücke zwischen zwei Rundstegen; bis < 1 = abgerissen, das Ende hängt hinunter
  const bruecke = (i, j, y, ra, rb, bis = 1) => { const [x0, z0] = platz[i], [x1, z1] = platz[j], l0 = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l0, dz = (z1 - z0) / l0, l = l0 - ra - rb + 0.5, ax = x0 + dx * (ra - 0.25), az = z0 + dz * (ra - 0.25), n = Math.round(l / 0.62), nb = Math.round(n * bis), qx = -dz, qz = dx;
    const hoehe = u => y - 0.09 - (bis === 1 ? 0.5 * Math.sin(u * Math.PI) ** 2 * 0.4 : 0.9 * (u / bis) ** 2 * 0.5), G = [[], []];
    for (let k = 0; k <= nb; k++) { const u = k / n, m = V(ax + dx * l * u, hoehe(u), az + dz * l * u), t = zw(0.42, 0.56), b = 0.98 + zw(-0.05, 0.05);
      B.balken(S.holz, V(m.x - qx * b, m.y, m.z - qz * b), V(m.x + qx * b, m.y + zw(-0.03, 0.03), m.z + qz * b), 0.52, 0.09, { ton: [t, t, t] });
      if (k % 2 === 0) for (const s of [0, 1]) { const c = s ? 1 : -1, h = V(m.x + qx * 1.02 * c, m.y + 1.05, m.z + qz * 1.02 * c); G[s].push(h); if (k % 4 === 0) B.balken(S.eisen, V(h.x, m.y, h.z), h, 0.035); } }
    for (const g of G) if (g.length > 1) B.rohr(S.eisen, g, 0.045, { seiten: 4 });
    if (bis < 1) { let p = V(ax + dx * l * bis, hoehe(bis), az + dz * l * bis); for (let k = 0; k < 9; k++) { const t = zw(0.4, 0.54), q = V(p.x + dx * 0.12, p.y - 0.62, p.z + dz * 0.12), dreh = zw(-0.2, 0.2); B.balken(S.holz, V(q.x - qx, q.y - dreh, q.z - qz), V(q.x + qx, q.y + dreh, q.z + qz), 0.09, 0.48, { ton: [t, t, t] }); p = q; } }
    const L = l * bis; festerQuader(welt, V(ax + dx * L / 2, y - 0.2, az + dz * L / 2), V(1.05, 0.12, L / 2), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(dx, dz))); };
  // Hütte am Stamm: Holzwände, steiles Schindeldach, warmes Fenster. gier = Richtung der Tür
  const huette = (x, y, z, gier, b = 3.6, t = 3, h = 2.5) => { const m = new T.Matrix4().makeRotationY(gier).setPosition(x, y, z), P = (a, c, d) => V(a, c, d).applyMatrix4(m), Q = (a, c, d) => { const v = P(a, c, d); return [v.x, v.y, v.z]; };
    B.quader(S.holz, new T.Matrix4().makeRotationY(gier).setPosition(x, y + h / 2, z), b / 2, h / 2, t / 2, { fase: 0.08, ton: [0.44, 0.43, 0.46] });
    for (const s of [-1, 1]) for (const f of [-1, 1]) B.balken(S.holz, P(s * b / 2, 0, f * t / 2), P(s * b / 2, h + 0.1, f * t / 2), 0.2, 0.2, { ton: [0.36, 0.35, 0.38] });
    const g = h + 2.1, o = 0.5, T1 = [0.5, 0.5, 0.52]; for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const u0 = k / 5, u1 = (k + 1.12) / 5, x0 = s * (b / 2 + o) * (1 - u0), x1 = s * (b / 2 + o) * (1 - Math.min(1, u1)), y0 = h - 0.35 + (g - h + 0.35) * u0 + 0.1, y1 = h - 0.35 + (g - h + 0.35) * Math.min(1, u1), d = t / 2 + o, p = [Q(x0, y0, d), Q(x0, y0, -d), Q(x1, y1, -d), Q(x1, y1, d)], w = T1.map(v => v * zw(0.86, 1.12)); B.flaeche(S.dach, s > 0 ? p : p.reverse(), w); const q = [Q(x0, y0 - 0.1, d), Q(x0, y0 - 0.1, -d), Q(x0, y0, -d), Q(x0, y0, d)]; B.flaeche(S.dach, s > 0 ? q : q.reverse(), w, 0.6); }
    for (const f of [-1, 1]) { const p = [Q(-b / 2, h, f * t / 2), Q(b / 2, h, f * t / 2), Q(0, g - 0.2, f * t / 2)]; B.flaeche(S.holz, f > 0 ? p : p.reverse(), [0.4, 0.39, 0.42]); }
    const tafel = (a, c, br, ho, z, stoff, ton) => B.flaeche(stoff, [Q(a - br / 2, c, z), Q(a + br / 2, c, z), Q(a + br / 2, c + ho, z), Q(a - br / 2, c + ho, z)], ton), v = t / 2 + 0.03;
    tafel(-0.75, 0, 1, 2, v, S.dunkel, [0.3, 0.3, 0.32]); tafel(0.85, 0.95, 0.95, 0.95, v, S.fenster); B.balken(S.holz, P(0.38, 1.42, v + 0.03), P(1.32, 1.42, v + 0.03), 0.07); B.balken(S.holz, P(0.85, 0.95, v + 0.03), P(0.85, 1.9, v + 0.03), 0.07);
    lichter.laterne(P(0.85, 1.5, t / 2 + 0.7), 7, 1.0); festerQuader(welt, V(x, y + h / 2 + 0.4, z), V(b / 2, h / 2 + 0.4, t / 2), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), gier)); };
  // Banner der Jäger: dunkelblaues Tuch mit einem hellen Schnitt quer hindurch
  S.banner = toon('figur2', { ton: true, muster: null, beidseitig: true }); S.schnitt = toon('hell', { ton: true, muster: null, beidseitig: true });
  const banner = (x, y, z, gier, l = 5) => { const c = Math.cos(gier), n = Math.sin(gier), q = (a, h, d = 0) => [x + c * a + n * d, y - h, z - n * a + c * d]; B.balken(S.holz, V(...q(-1, 0)), V(...q(1, 0)), 0.12); B.flaeche(S.banner, [q(-0.8, l), q(0, l - 0.7), q(0.8, l), q(0.8, 0), q(-0.8, 0)], [0.5, 0.5, 0.5]);
    for (const d of [0.03, -0.03]) B.flaeche(S.schnitt, [q(-0.62, l * 0.6, d), q(-0.5, l * 0.6 + 0.16, d), q(0.66, l * 0.24, d), q(0.4, l * 0.27, d)], [0.55, 0.55, 0.55]); };
  { const y = 26, A = rundsteg(6, y, [0.5, 2.64, 3.6, 5.8], 5.2), a = rundsteg(7, y, [2.2, 5.3]), b = rundsteg(8, y, [0.9, 4.2]), c = rundsteg(9, y, [3.5, 5.9], 5.4); rundsteg(10, 22, [0.4, 4.0]);
    bruecke(7, 9, y, a, c); bruecke(9, 8, y, c, b); bruecke(7, 8, y, a, b); bruecke(8, 6, y, b, A, 0.34); bruecke(6, 7, y, A, a, 0.2);
    huette(-24.2, y, 104.5, 1.15); huette(23.4, y, 108.6, -1.3, 3.8, 3.2, 2.7); huette(-7.6, y, 136, 0.9, 3.4, 2.8); huette(7.2, y, 134.6, -0.75, 3.2, 2.8);
    // Trophäen: abgeschlagene Masken an den Stämmen, Banner am Ausguck und über der Siedlung
    maske(lage(V(-1, 31.6, 130 - 5.05), Math.PI, 0.12, 0.08), 1.25, 0.6); for (const u of [-1, 1]) maske(lage(V(-1 + u * 2.6, 30.6, 130 - 4.6), Math.PI - u * 0.5, 0.12, u * 0.2), 0.7, 0.55, 0);
    banner(-17, 36, 101 + 5.0, 0); banner(16, 36, 105 + 5.2, 0); banner(0, 36, 70 + 6, 0, 6); banner(-1, 41, 130 - 5.4, Math.PI, 7);
    // Seile mit Lämpchen zwischen den Kronen
    for (const [i, j] of [[7, 8], [8, 9], [9, 7]]) { const p = platz[i], q = platz[j], l = []; for (let k = 0; k <= 14; k++) { const u = k / 14; l.push(V(p[0] + (q[0] - p[0]) * u, 33.5 - 3.4 * 4 * u * (1 - u) * 0.5, p[1] + (q[1] - p[1]) * u)); if (k > 1 && k < 13 && k % 2 === 0) lichter.birne(V(l[k].x, l[k].y - 0.14, l[k].z)); } B.rohr(S.eisen, l, 0.03, { seiten: 4 }); }
    for (const [x, yy, z] of [[-10.6, y, 121.4], [-9.6, y, 122], [7.6, y, 123.2], [-24.6, y, 98]]) { const g = zw(0.7, 1); B.kiste(S.holz, x, z, g, g, yy, yy + g, { dreh: zw(0, 1), ton: [0.46, 0.45, 0.47] }); }
  }

  B.backen(gruppe, { schatten: s => s !== S.pilz && s !== S.kerze && s !== S.fenster });
  H.backen(gruppe, s => s === S.rinde);
  lichter.bauen(gruppe);

  // ---------- Mondbahnen und Glühwürmchen ----------
  const { Fn, abs, attribute, cameraPosition, color, dot, float, fract, instanceIndex, length, max, mix, normalize, positionGeometry, positionWorld, sin, smoothstep, uv, vec3, vec4, cameraProjectionMatrix, cameraViewMatrix, varying } = T.TSL;
  const bahn = new T.NodeMaterial(); Object.assign(bahn, { lights: false, fog: false, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
  bahn.colorNode = Fn(() => { const q = uv(), r = abs(q.x.sub(0.5)).mul(2), nah = smoothstep(7, 26, length(positionWorld.sub(cameraPosition))), streif = sin(q.x.mul(23).add(WELT.zeit.mul(0.13))).mul(0.22).add(0.78);
    return vec4(color(PALETTE.mondlicht), smoothstep(1, 0.15, r).mul(smoothstep(0, 0.3, q.y)).mul(smoothstep(1, 0.72, q.y)).mul(streif).mul(nah).mul(0.085)); })();
  const strahlen = new T.Group(), quer = V().crossVectors(MOND, V(0, 1, 0)).normalize();
  for (const [x, z, b] of [[-16, -20, 15], [10, 4, 20], [-34, 26, 12], [34, -34, 14], [4, -64, 16]]) { const g = new T.PlaneGeometry(b, 118), m = new T.Mesh(g, bahn); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(quer, MOND, V().crossVectors(quer, MOND))); m.position.set(x, 0, z).addScaledVector(MOND, 57); m.renderOrder = 2; strahlen.add(m); }
  gruppe.add(strahlen);
  { const N = 150, g = new T.InstancedBufferGeometry(), f = new T.PlaneGeometry(2, 2); g.index = f.index; g.setAttribute('position', f.attributes.position); const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const w = zw(0, 6.283), d = 8 + 120 * Math.sqrt(rnd()); a.set([Math.sin(w) * d, zw(0.5, 24) * rnd() + 0.6, Math.cos(w) * d, rnd()], i * 4); }
    g.setAttribute('ga', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
    const m = new T.NodeMaterial(); Object.assign(m, { lights: false, fog: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    const p = attribute('ga', 'vec4'), t = WELT.zeit, l = p.xyz.add(vec3(sin(t.mul(0.4).add(p.w.mul(40))), sin(t.mul(0.6).add(p.w.mul(70))).mul(0.6), sin(t.mul(0.33).add(p.w.mul(90)))).mul(1.4));
    m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(l, 1)).add(vec4(positionGeometry.xy.mul(0.11), 0, 0)));
    const q = varying(positionGeometry.xy), s = varying(sin(t.mul(1.1).add(p.w.mul(50))).mul(0.5).add(0.5)); m.colorNode = vec4(color(PALETTE.lampe[0]).mul(1.3), smoothstep(1, 0.1, length(q)).mul(s));
    const n = new T.Mesh(g, m); n.frustumCulled = false; n.renderOrder = 3; gruppe.add(n); }

  const kuppel = himmelBauen(szene);
  WELT.dunstOben.value = 17; WELT.dunstUnten.value = -14; WELT.weite.value = 178; WELT.nass.value = 0;
  if (grafik) {
    grafik.nachtLicht(MOND, { mitte: V(0, 40, 22), feld: 138, weit: 250, zahlen: WELT.lampenZahl });
    grafik.kamera.far = 1800; grafik.kamera.near = 0.1; grafik.kamera.updateProjectionMatrix();
  }
  const bild = (dt, kamera, fuss) => { WELT.zeit.value += dt; kuppel.position.copy(kamera.position); lichter.bild(kamera, fuss); };
  // Übungsmasken an langen Seilen (kampf.js zerschlägt sie), eigene Netze, damit sie verschwinden können
  const uebung = ORTE.uebung.map((p, i) => { const h = new Haufen(), g = new T.Group(), alt = H.dazu; H.dazu = (...a) => h.dazu(...a); maske(lage(V(0, 0, 0), 0, 0.1, i ? 0.1 : -0.12), 1.15, 0.62); H.dazu = alt; h.backen(g); const l = 30, seil = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, l, 4).translate(0, l / 2 + 1.4, 0), S.dunkelSeil ||= toon('holz')); g.add(seil); g.position.copy(p); g.traverse(n => { n.matrixAutoUpdate = true; n.castShadow = false; }); szene.add(g); return { p: p.clone(), netz: g }; });
  return { gruppe, anker: [], staemme, bild, ORTE, uebung };
}
