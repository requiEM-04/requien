// Was die Requien und die Vesper übrig lassen, für beide Welten: aufgeschnittene Bäume mit Fleisch und Rippen, Säcke aus Haut mit Menschen darin,
// aufgespannte Häute, Knochenhaufen, Ranken aus Fleisch, altes Blut. Alles nur Bild, nichts davon hält jemanden auf.
// Die Welt gibt ihre Sammler (H, B), Stoffe (S) und den Zufall herein, wie bei werkstatt.js.
import * as T from 'drei';
import { Stoff, WELT, toon } from './stoffe.js?v=r0.6';

const V = (x, y, z) => new T.Vector3(x, y, z);
const { cos, instanceIndex, float, max, positionGeometry, positionLocal, pow, sin, vec3 } = T.TSL;

export function schreckenStoffe(S) {
  S.fleisch = toon('fleisch', { ton: true, muster: 'fleisch', beidseitig: true }); S.knochen = toon('knochen', { ton: true, muster: null }); S.haut = toon('narbe', { ton: true, muster: 'haut', beidseitig: true }); S.strick = toon('seil', { ton: true, muster: null });
  return S;
}

export function schrecken({ H, B, S, rnd, zw }) {
  const saecke = [], flecken = [], tropfen = [];
  // Gewölbte Fläche aus einem Raster: P(i, j) → Punkt, k(i, j) → Ton
  const gewebe = (stoff, nx, ny, P, k) => {
    const p = [], pos = [], nor = [], ton = [], uv = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) p.push(P(i / nx, j / ny)); const q = (i, j) => p[Math.max(0, Math.min(ny, j)) * (nx + 1) + Math.max(0, Math.min(nx, i))];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = V().subVectors(q(i + 1, j), q(i - 1, j)), b = V().subVectors(q(i, j + 1), q(i, j - 1)), n = a.cross(b).normalize(), o = q(i, j), t = k(i / nx, j / ny); pos.push(o.x, o.y, o.z); nor.push(n.x, n.y, n.z); ton.push(t, t, t, 0); uv.push(0, 0); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } H.dazu(stoff, p[0].x, p[0].z, { pos, nor, ton, uv, idx });
  };
  // Schlauch mit wechselnder Dicke r(u), Netz mit weichen Normalen
  const strang = (stoff, punkte, r, seiten = 7, ton = u => 0.5) => {
    const n = punkte.length, pos = [], nor = [], tn = [], uv = [], idx = [];
    punkte.forEach((p, i) => { const d = V().subVectors(punkte[Math.min(n - 1, i + 1)], punkte[Math.max(0, i - 1)]).normalize(), q = V().crossVectors(d, Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), h = V().crossVectors(q, d), u = i / (n - 1), R = r(u), t = ton(u);
      for (let k = 0; k <= seiten; k++) { const w = k / seiten * 6.2832, c = Math.cos(w), s = Math.sin(w), x = q.x * c + h.x * s, y = q.y * c + h.y * s, z = q.z * c + h.z * s; pos.push(p.x + x * R, p.y + y * R, p.z + z * R); nor.push(x, y, z); tn.push(t, t, t, 0); uv.push(0, 0); } });
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < seiten; k++) { const a = i * (seiten + 1) + k, b = a + seiten + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } H.dazu(stoff, punkte[0].x, punkte[0].z, { pos, nor, ton: tn, uv, idx });
  };
  // Tau aus drei Strängen, umeinander gedreht: r = Dicke des ganzen Taus, jeh = Umdrehungen je m
  const tau = (stoff, punkte, r, { jeh = 0.09, ton = 0.46, teile = 3, seiten = 4 } = {}) => {
    let l = 0; const weg = punkte.map((p, i) => l += i ? p.distanceTo(punkte[i - 1]) : 0), n = Math.max(6, Math.round(l * jeh * 6.5)), an = s => { let i = 1; while (i < weg.length - 1 && weg[i] < s) i++; const u = (s - weg[i - 1]) / Math.max(0.001, weg[i] - weg[i - 1]); return V().lerpVectors(punkte[i - 1], punkte[i], u); };
    for (let t = 0; t < teile; t++) strang(stoff, Array.from({ length: n + 1 }, (_, k) => { const s = l * k / n, p = an(s), d = an(Math.min(l, s + 0.5)).sub(an(Math.max(0, s - 0.5))).normalize(), q = V().crossVectors(d, V(0, 1, 0)).normalize(), h = V().crossVectors(q, d), w = s * jeh * 6.283 + t / teile * 6.283; return p.addScaledVector(q, Math.cos(w) * r * 0.5).addScaledVector(h, Math.sin(w) * r * 0.5); }), () => r * 0.56, seiten, u => ton * (0.84 + 0.2 * Math.sin(u * n * 0.7 + t * 2)));
  };
  const bogen = (a, b, c, n = 7) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1), v = 1 - u; return V(a.x * v * v + 2 * b.x * u * v + c.x * u * u, a.y * v * v + 2 * b.y * u * v + c.y * u * u, a.z * v * v + 2 * b.z * u * v + c.z * u * u); });

  // Aufgeschnitten: P(a, y, b) = a vor der Wand, y hoch, b quer. h Höhe, w halbe Breite, tief hinein. Wülste am Rand, Rippen, die sich öffnen, gerissene Stiche
  const schlund = (P, { h = 12, w = 2.6, tief = 4, vor = 1, rippen = 5, dick = 1 } = {}) => {
    const breit = v => w * Math.pow(Math.max(0, Math.sin(Math.PI * (0.1 + v * 0.9))), 0.6) * (1 + 0.12 * Math.sin(v * 17)) + 0.05, rand = (v, s) => P(vor + 0.25 * Math.sin(v * 9 + s), v * h, s * breit(v));
    gewebe(S.fleisch, 12, 12, (u, v) => { const x = u * 2 - 1, c = 1 - x * x; return P(vor - tief * Math.pow(c, 0.7) * Math.min(1, breit(v) / w * 1.1) + 0.35 * Math.sin(x * 7 + v * 13) * c, v * h, x * breit(v)); }, (u, v) => 0.44 - 0.33 * Math.pow(1 - (u * 2 - 1) ** 2, 1.2));
    for (const s of [-1, 1]) { strang(S.fleisch, Array.from({ length: 13 }, (_, i) => rand(i / 12, s)), u => (0.34 + 0.24 * Math.abs(Math.sin(u * 11 + s))) * dick, 7, () => 0.38); strang(S.haut, Array.from({ length: 13 }, (_, i) => { const q = i / 12; return P(vor - 0.15, q * h, s * (breit(q) + 0.5 * dick)); }), () => 0.42 * dick, 6, () => 0.44); }
    for (let i = 0; i < rippen; i++) { const v = 0.24 + 0.5 * i / Math.max(1, rippen - 1), y = v * h, b = breit(v); for (const s of [-1, 1]) { const l = zw(0.82, 1.18); strang(S.knochen, bogen(P(vor - tief * 0.86, y + 0.9, s * 0.25), P(vor - tief * 0.45, y + 1.1, s * b * 1.35), P(vor + zw(0.5, 1.5), y - zw(0.2, 1), s * b * 0.62 * l), 8), u => (0.2 * (1 - 0.6 * u * u) + 0.03) * dick, 6, u => 0.56 - 0.2 * (1 - u)); } }
    for (let i = 0; i < 5; i++) { const v = 0.18 + 0.17 * i, b = breit(v), y = v * h, ganz = i > 2; if (ganz) B.rohr(S.strick, bogen(P(vor + 0.4, y, -b - 0.9), P(vor + 1.1, y - 0.5, 0), P(vor + 0.4, y + zw(-0.5, 0.5), b + 0.9), 6), 0.1 * dick, { seiten: 5 }); else for (const s of [-1, 1]) B.rohr(S.strick, bogen(P(vor + 0.4, y, s * (b + 0.9)), P(vor + 0.9, y + 0.1, s * b * 0.8), P(vor + 0.7, y - zw(1, 2.2), s * b * 0.72), 5), 0.1, { seiten: 5 }); }
    { const p = P(vor + 0.4, 0, 0); flecken.push([p.x, 0, p.z, w * 1.7, { art: 1 }]); tropfen.push([P(vor - 0.3, h * 0.62, zw(-1, 1)), 0.8, 0.06]); }
  };
  // Ein Mensch, bis zur Brust in Haut eingenäht, kopfüber an einem Seil. ab = Aufhängung, l = Seil, g = Größe
  const sack = (ab, l, g = 3) => { const u = V(ab.x, ab.y - l, ab.z); B.rohr(S.strick, [ab, u], 0.05, { seiten: 4 }); saecke.push({ p: u, g, w: zw(0, 6.283) }); if (rnd() < 0.55) tropfen.push([V(u.x, u.y - g * 1.24, u.z), zw(0.7, 2.2), 0.045]); };
  // Haut zwischen vier Ecken aufgespannt: Kanten ziehen nach innen, in der Mitte hängt sie durch
  const haut = (a, b, c, d, durch = 0.8) => {   // a oben links, b oben rechts, c unten rechts, d unten links
    const n = V().subVectors(b, a).cross(V().subVectors(d, a)).normalize(), loch = zw(0, 9);
    gewebe(S.haut, 8, 8, (u, v) => { const ein = 0.16, x = u + (0.5 - u) * ein * Math.sin(v * Math.PI) * 2 * (Math.abs(u - 0.5) * 2), y = v + (0.5 - v) * ein * Math.sin(u * Math.PI) * 2 * (Math.abs(v - 0.5) * 2), o = V().lerpVectors(a, b, x), t = V().lerpVectors(d, c, x), p = o.lerp(t, y); return p.addScaledVector(n, Math.sin(u * 3.14) * Math.sin(v * 3.14) * durch + 0.12 * Math.sin(u * 9 + loch) * Math.sin(v * 8)); }, (u, v) => 0.52 - 0.1 * Math.sin(u * 5 + v * 7 + loch));
  };
  // Knochen: Röhre mit zwei Köpfen; Schädel: Kugel mit dunklen Höhlen
  const knochen = (p, d, l, r) => strang(S.knochen, [0, 0.12, 0.88, 1].map(u => V(p.x + d.x * l * (u - 0.5), p.y + d.y * l * (u - 0.5), p.z + d.z * l * (u - 0.5))), u => r * (Math.abs(u - 0.5) > 0.45 ? 1.15 : Math.abs(u - 0.5) > 0.3 ? 1.5 : 0.8), 4, () => 0.5 + 0.08 * Math.sin(p.x * 9));
  const eck = new T.IcosahedronGeometry(1, 1), kp = eck.attributes.position, sE = new Map(), sP = [], sI = []; for (let i = 0; i < kp.count; i++) { const v = [kp.getX(i), kp.getY(i), kp.getZ(i)], k = v.map(x => x.toFixed(3)).join(); if (!sE.has(k)) { sE.set(k, sP.length); sP.push(v); } sI.push(sE.get(k)); }
  const schaedel = (p, r, gier, nick = 0) => { const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(nick, gier, zw(-0.5, 0.5), 'YXZ')).setPosition(p.x, p.y, p.z), pos = [], nor = [], ton = [], uv = [], v = V(); const g = (a, b, c) => Math.exp(-(((a - b) / c) ** 2));
    for (const [x, y, z] of sP) { const kiefer = y < -0.2 ? 0.72 : 1, auge = g(Math.abs(x), 0.42, 0.24) * g(y, 0, 0.26) * (z > 0.3 ? 1 : 0); v.set(x * r * 0.82 * kiefer, y * r * (y < 0 ? 1.12 : 1), z * r * (z > 0 ? 0.92 : 1.08) - auge * r * 0.25).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.set(x, y, z).transformDirection(m); nor.push(v.x, v.y, v.z); const k = (0.56 + 0.08 * y) * (1 - 0.85 * Math.min(1, auge * 1.4)) * (y < -0.45 && z > 0.4 ? 0.5 : 1); ton.push(k, k, k, 0); uv.push(0, 0); } H.dazu(S.knochen, p.x, p.z, { pos, nor, ton, uv, idx: sI }); };
  // Was vom Fressen übrig bleibt: Schädel, Rippen, Knochen, ein blutiger Fleck
  const reste = (x, z, r, n = 14, y = 0) => {
    for (let i = 0; i < n; i++) { const w = zw(0, 6.283), d = r * Math.sqrt(rnd()), hoch = Math.max(0, 1 - d / r) * r * 0.32, q = V(x + Math.cos(w) * d, y + 0.16 + hoch * rnd(), z + Math.sin(w) * d); if (i % 4 === 0) schaedel(q.setY(q.y + 0.2), zw(0.34, 0.6), zw(0, 6.283), zw(-0.6, 0.6)); else knochen(q, V(Math.cos(w * 3), zw(-0.25, 0.25), Math.sin(w * 3)).normalize(), zw(1.1, 2.8), zw(0.07, 0.14)); }
    if (r > 2.5) { const g = zw(0, 6.283), l = r * 0.55, tx = Math.cos(g), tz = Math.sin(g); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const o = (i - 2.5) * 0.62, a = V(x + tx * o, y + 0.35, z + tz * o); strang(S.knochen, bogen(a, V(a.x - tz * s * l * 0.75, y + l * 1.15, a.z + tx * s * l * 0.75), V(a.x - tz * s * l * 0.35, y + l * zw(1.15, 1.5), a.z + tx * s * l * 0.35), 5), u => 0.13 * (1 - 0.6 * u), 4, () => 0.52); } }   // ein aufgebrochener Brustkorb
    flecken.push([x, y, z, r * 1.25, { art: 1 }]); for (let i = 0; i < 4; i++) { const w = zw(0, 6.283), d = r * zw(0.9, 1.9); flecken.push([x + Math.cos(w) * d, y, z + Math.sin(w) * d, r * zw(0.3, 0.7), {}]); }
  };
  // Ranke aus Fleisch: kriecht vom Baum weg über den Boden
  const ranke = (x, z, w, l, r = 0.55) => { const p = []; let a = w, px = x, pz = z; for (let i = 0; i <= 12; i++) { const u = i / 12; p.push(V(px, 0.12 + r * 0.4 * (1 - u) + Math.max(0, Math.sin(i * 1.9)) * 0.45 * (1 - u), pz)); a += zw(-0.42, 0.42); px += Math.cos(a) * l / 12; pz += Math.sin(a) * l / 12; } strang(S.fleisch, p, u => r * (1 - 0.86 * u) * (1 + 0.22 * Math.sin(u * 26)), 6, u => 0.32 - 0.08 * u); };
  // Rinnsal: Kette aus gestreckten Flecken von a nach b
  const rinnsal = (a, b, r) => { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / (r * 3)), w = Math.atan2(b.z - a.z, b.x - a.x) + Math.PI / 2; for (let i = 0; i <= n; i++) { const u = i / n; flecken.push([a.x + (b.x - a.x) * u + zw(-0.3, 0.3) * r, a.y, a.z + (b.z - a.z) * u + zw(-0.3, 0.3) * r, r * zw(0.8, 1.2), { art: 1, streck: 2.4, w }]); } };

  // Alle Säcke in einem Aufruf: sie schwingen, und ab und zu bewegt sich darin noch jemand
  const saeckeBauen = gruppe => {
    if (!saecke.length) return;
    // Kopfüber an den Füßen aufgehängt: [Höhe, halbe Breite, halbe Tiefe, Ton, rot]. Bis zur Brust in Haut eingenäht, Kopf und Arme hängen heraus
    const seg = 7, pos = [], nor = [], ton = [], idx = [], pro = [[-0.02, 0.03, 0.03, 0.3, 0], [0.07, 0.075, 0.06, 0.36, 0], [0.19, 0.12, 0.09, 0.52, 0], [0.43, 0.158, 0.115, 0.54, 0], [0.53, 0.18, 0.125, 0.5, 0.1], [0.61, 0.15, 0.105, 0.44, 0.2], [0.72, 0.198, 0.13, 0.5, 0.35], [0.795, 0.222, 0.112, 0.46, 0.55], [0.835, 0.12, 0.09, 0.4, 0.75], [0.875, 0.066, 0.07, 0.38, 0.9], [0.945, 0.09, 0.108, 0.42, 0.85], [0.985, 0.062, 0.076, 0.36, 0.95], [1.005, 0.012, 0.014, 0.3, 1]];
    const rot = (t, k) => ton.push(t * (1 - 0.35 * k), t * (1 - 0.72 * k), t * (1 - 0.72 * k), 0);
    pro.forEach(([v, rx, rz, t, k]) => { for (let i = 0; i <= seg; i++) { const w = i / seg * 6.2832, c = Math.cos(w), s = Math.sin(w), q = 1 + (v < 0.8 ? 0.07 * Math.sin(w * 3 + v * 21) : 0); pos.push(c * rx * q, -v, s * rz * q); const l = Math.hypot(c / rx, s / rz); nor.push(c / rx / l, 0, s / rz / l); rot(t * (i % 2 ? 1 : 0.88), k); } });
    for (let j = 0; j < pro.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    for (const s of [-1, 1]) { const ab = pos.length / 3, arm = [[0.2, 0.8, 0.045], [0.185, 0.93, 0.036], [0.15, 1.06, 0.03], [0.135, 1.15, 0.026], [0.13, 1.21, 0.034], [0.125, 1.28, 0.01]]; arm.forEach(([x, v, r], j) => { for (let i = 0; i <= 4; i++) { const w = i / 4 * 6.2832; pos.push(s * x + Math.cos(w) * r, -v - (s > 0 ? 0.03 * j : 0), Math.sin(w) * r + 0.02 * j * s); nor.push(Math.cos(w), 0, Math.sin(w)); rot(0.44, 0.5 + 0.1 * j); } }); for (let j = 0; j < arm.length - 1; j++) for (let i = 0; i < 4; i++) { const a = ab + j * 5 + i, b = a + 5; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    // Stricke um Füße, Knie, Hüfte und Brust
    for (const [v, rx, rz] of [[0.075, 0.09, 0.075], [0.3, 0.14, 0.11], [0.6, 0.176, 0.128]]) { const ab = pos.length / 3; for (let i = 0; i <= seg; i++) { const w = i / seg * 6.2832, c = Math.cos(w), s = Math.sin(w); for (const [d, y] of [[0, 0.014], [0.018, 0], [0, -0.014]]) { pos.push(c * (rx + d), -v + y + 0.03 * Math.sin(w + v * 9), s * (rz + d)); nor.push(c, y * 30, s); ton.push(0.2, 0.17, 0.14, 0); } } for (let i = 0; i < seg; i++) for (let k = 0; k < 2; k++) { const a = ab + i * 3 + k; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('ton', new T.Float32BufferAttribute(ton, 4)); g.setIndex(idx);
    const m = new Stoff({ rolle: 'narbe', ton: true, muster: 'haut', beidseitig: true, haengt: true }), t = WELT.zeit, i = float(instanceIndex), y = positionGeometry.y, zuckt = pow(max(sin(t.mul(0.43).add(i.mul(2.17))), 0), 40).mul(sin(t.mul(27).add(i))).mul(0.14);
    m.positionNode = positionLocal.add(vec3(sin(t.mul(0.7).add(i.mul(1.7))).mul(0.16).add(zuckt), 0, cos(t.mul(0.53).add(i.mul(2.9))).mul(0.16)).mul(y));
    // Je Feld von 110 m ein Netz, damit wegfällt, was nicht im Bild ist
    const felder = new Map(), o = new T.Object3D(); for (const q of saecke) { const k = Math.floor(q.p.x / 110) + ',' + Math.floor(q.p.z / 110); felder.has(k) ? felder.get(k).push(q) : felder.set(k, [q]); }
    for (const L of felder.values()) { const n = new T.InstancedMesh(g, m, L.length); L.forEach((q, k) => { o.position.copy(q.p); o.rotation.y = q.w; o.scale.setScalar(q.g); o.updateMatrix(); n.setMatrixAt(k, o.matrix); }); n.computeBoundingSphere(); n.boundingSphere.radius += 2; n.receiveShadow = true; gruppe.add(n); }
  };
  return { schlund, tau, sack, haut, knochen, schaedel, reste, ranke, rinnsal, strang, gewebe, bogen, saeckeBauen, saecke, flecken, tropfen };
}
