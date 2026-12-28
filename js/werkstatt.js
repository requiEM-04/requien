// Werkstatt: Bauteile, aus denen beide Welten entstehen (wald.js, stadt.js): Stämme, Äste, Laub, Heiligenmasken, Laternen, Banner,
// Lichtbahnen und Schwebstaub. Die Welt gibt ihre Sammler (H, B), Stoffe (S), den Zufall (rnd, zw) und den Maßstab M herein.
import * as T from 'drei';
import { festeSaeule } from './physik.js?v=r0.5';
import { PALETTE } from './farben.js?v=r0.5';
import { NISCHE, SONNE, WELT } from './stoffe.js?v=r0.5';
import { vieleck } from './baukasten.js?v=r0.5';

const V = (x, y, z) => new T.Vector3(x, y, z);

// Sammelt fertige Dreiecke mit weichen Normalen je Stoff und Feld
export class Haufen {
  constructor(feld = 120) { this.feld = feld; this.je = new Map(); }
  dazu(stoff, x, z, { pos, nor, ton, uv, idx }) {
    const f = stoff.weit ? 1e6 : this.feld, k = stoff.id + '|' + Math.floor(x / f) + '|' + Math.floor(z / f);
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

export function werkstatt({ H, B, S, lichter, rnd, zw, welt, staemme, M, HOEHE }) {
  // Rippen im Umriss, unten Brettwurzeln, nach oben schlanker. loch = Winkel einer Höhlung am Fuß (Beisetzung)
  const stamm = (x, z, r, { seg = 28, hoehe = HOEHE, oben = 0.62, stufen = [0, 1, 2.6, 5.2, 9.5, 16, 28, 48, 78, 115, 1e9], fest = true, ton = null, loch = null, naht = 0.04 } = {}) => {
    const pos = [], nor = [], tn = [], uv = [], idx = [], n = 5 + Math.floor(rnd() * 4), f1 = zw(0, 6.3), f2 = zw(0, 6.3), dreh = zw(-0.012, 0.012) / M, hell = ton ?? zw(0.42, 0.56), schief = [zw(-2.4, 2.4), zw(-2.4, 2.4)];
    const R = (w, y) => {
      const u = 1 - (1 - oben) * Math.min(1, y / hoehe), fl = Math.exp(-y / (3.4 * M)), wt = w + y * dreh;
      let q = u * (1 + 0.045 * Math.sin(wt * n * 2 + f2) + 0.03 * Math.sin(wt * 3 + f1)) + fl * (0.26 + 0.5 * Math.max(0, Math.cos(wt * n + f1)) ** 2);
      if (loch != null) { const d = Math.atan2(Math.sin(w - loch), Math.cos(w - loch)), k = Math.max(0, 1 - (d / 0.42) ** 2) * Math.max(0, 1 - (Math.max(0, y - 2.5 * M) / (4.2 * M)) ** 2); q *= 1 - 0.55 * Math.min(1, k * 2.4); }
      return q * r;
    };
    const ys = stufen.map(y => Math.min(y, hoehe));
    const P = (i, y) => { const w = i / seg * Math.PI * 2, q = R(w, y), k = (y / hoehe) ** 2; return [x + Math.cos(w) * q + schief[0] * k, y, z + Math.sin(w) * q + schief[1] * k]; };
    ys.forEach((y, j) => { for (let i = 0; i <= seg; i++) {
      const p = P(i, y), a = P(i + 0.25, y), b = P(i - 0.25, y), o = P(i, y + 0.4), u = P(i, Math.max(0, y - 0.4)), t = [a[0] - b[0], 0, a[2] - b[2]], s = [o[0] - u[0], o[1] - u[1], o[2] - u[2]];
      const nx = s[1] * t[2] - s[2] * t[1], ny = s[2] * t[0] - s[0] * t[2], nz = s[0] * t[1] - s[1] * t[0], l = Math.hypot(nx, ny, nz) || 1;
      pos.push(...p); nor.push(nx / l, ny / l, nz / l); uv.push(i / seg * Math.PI * 2 * r, y);
      const w = i / seg * Math.PI * 2, tief = loch != null && Math.abs(Math.atan2(Math.sin(w - loch), Math.cos(w - loch))) < 0.3 && y < 5 * M ? 0.35 : 1, k = hell * (0.8 + 0.26 * Math.min(1, y / 60)) * tief; tn.push(k, k * 0.98, k * 1.03, naht);
    } });
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    H.dazu(S.rinde, x, z, { pos, nor, ton: tn, uv, idx });
    if (fest) { festeSaeule(welt, V(x, hoehe / 2, z), hoehe / 2, r * 0.97); festeSaeule(welt, V(x, 1.4 * M, z), 1.4 * M, r * 1.32); staemme.push({ x, z, r }); }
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

  // Heiligenmaske: ovales, stilles Gesicht mit geschlossenen Augen, verwittert, mit einem Riss. m = Lage, r = halbe Breite, loch = offener Mund
  const maske = (m, r, hell = 0.62, riss = 1, blut = 0.9, fein = 1, loch = 0) => {
    const N = 16 * fein, M = 20 * fein, pos = [], nor = [], tn = [], uv = [], idx = [], g = (x, c, b) => Math.exp(-(((x - c) / b) ** 2));
    const tiefe = (u, v) => { const d = Math.min(1, u * u + v * v), a = Math.abs(u);
      return 0.62 * Math.sqrt(1 - d) + 0.2 * g(u, 0, 0.1) * g(v, -0.02, 0.24) + 0.1 * g(v, 0.27, 0.07) * g(a, 0.36, 0.26) - 0.17 * g(a, 0.37, 0.17) * g(v, 0.12, 0.09) + 0.07 * g(a, 0.37, 0.15) * g(v, 0.08, 0.05) + 0.07 * g(u, 0, 0.17) * g(v, -0.44, 0.045) - 0.05 * g(u, 0, 0.2) * g(v, -0.5, 0.025) + 0.05 * g(v, 0.62, 0.05); };
    const P = (i, j) => { const w = i / N * 6.283, q = j / M, u = Math.cos(w) * q, v = Math.sin(w) * q; return [u, v, V(u * r * (v < 0 ? 1 - 0.32 * v * v : 1), v * r * 1.42, tiefe(u, v) * r)]; };
    const n3 = new T.Matrix3().getNormalMatrix(m);
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N * 2; i++) {
      const [u, v, p] = P(i / 2, j), a = P(i / 2 + 0.3, Math.max(0.6, j))[2].sub(P(i / 2 - 0.3, Math.max(0.6, j))[2]), b = P(i / 2, j + 0.3)[2].sub(P(i / 2, j - 0.3)[2]), n = V().crossVectors(b, a).normalize(); if (n.z < 0) n.negate();
      const sp = Math.abs(u - 0.22 - 0.1 * Math.sin(v * 9) - v * 0.18) < 0.022 && v > -0.1, au = g(Math.abs(u), 0.37, 0.16) * g(v, 0.055, 0.022), mu = g(u, 0, 0.17) * g(v, -0.47, 0.02), k = hell * (sp && riss ? 0.35 : 1) * (1 - 0.7 * au) * (1 - 0.65 * mu) * (j === M ? 0.6 : 1) * (0.92 + 0.08 * Math.sin(u * 13 + v * 17));
      // Tränen: aus den geschlossenen Augen läuft es dunkel über die Wangen, aus dem Mund übers Kinn
      const tr = Math.min(1, blut * ((v < 0.05 ? 1 : 0) * g(Math.abs(u), 0.38 + 0.03 * Math.sin(v * 11 + u * 3), 0.07) * (v > -0.35 - 0.4 * Math.abs(Math.sin(u * 7 + r)) ? 1 : 0.15) + 0.8 * (v < -0.46 ? 1 : 0) * g(u, 0.03, 0.1)));
      p.applyMatrix4(m); n.applyMatrix3(n3).normalize(); pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); tn.push(k * (1 - 0.5 * tr), k * (1 - 0.9 * tr), k * 1.02 * (1 - 0.9 * tr), 0); uv.push(0, 0);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N * 2; i++) { if (loch) { const [u, v] = P(i / 2, j + 0.5); if ((u / 0.21) ** 2 + ((v + 0.47) / 0.17) ** 2 < 1) continue; } const a = j * (N * 2 + 1) + i, b = a + N * 2 + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    H.dazu(S.maske, m.elements[12], m.elements[14], { pos, nor, ton: tn, uv, idx });
  };
  const lage = (p, gier, neig = 0, roll = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(neig, gier, roll, 'YXZ')).setPosition(p.x, p.y, p.z);
  const laterne = (x, y, z, h = 2.5) => { B.kiste(S.holz, x, z, 0.2, 0.2, y, y + h, { fase: 0.04 }); B.kiste(S.kerze, x, z, 0.3, 0.3, y + h, y + h + 0.42, { fase: 0.05, ohne: '' }); B.turm(S.eisen, x, z, vieleck(4, 0.36), [[1, y + h + 0.42], [0.1, y + h + 0.75]], {}); lichter.laterne(V(x, y + h + 0.2, z), 9, 1.1); };
  const banner = (x, y, z, gier, l = 5) => { const c = Math.cos(gier), n = Math.sin(gier), k = l / 5, q = (a, h, d = 0) => [x + c * a * k + n * d, y - h, z - n * a * k + c * d]; B.balken(S.holz, V(...q(-1, 0)), V(...q(1, 0)), 0.16); B.flaeche(S.banner, [q(-0.8, l * 0.97), q(-0.35, l * 0.86), q(0, l), q(0.4, l * 0.84), q(0.8, l * 0.93), q(0.8, 0), q(-0.8, 0)], [0.5, 0.5, 0.5]);
    for (const d of [0.04, -0.04]) B.flaeche(S.schnitt, [q(-0.62, l * 0.6, d), q(-0.5, l * 0.6 + 0.16, d), q(0.66, l * 0.24, d), q(0.4, l * 0.27, d)], [0.5, 0.5, 0.5]); };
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
  // ---------- Sonnenbahnen im Dunst und Schwebstaub ----------
  const { Fn, abs, attribute, cameraPosition, color, dot, float, fract, instanceIndex, length, max, mix, normalize, positionGeometry, positionWorld, sin, smoothstep, uv, vec3, vec4, cameraProjectionMatrix, cameraViewMatrix, varying } = T.TSL;
  const schein = new T.NodeMaterial(); Object.assign(schein, { lights: false, fog: false, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
  schein.colorNode = Fn(() => { const q = uv(), r = abs(q.x.sub(0.5)).mul(2), nah = smoothstep(7, 26, length(positionWorld.sub(cameraPosition))), streif = sin(q.x.mul(23).add(WELT.zeit.mul(0.13))).mul(0.22).add(0.78);
    return vec4(color(PALETTE.sonnlicht), smoothstep(1, 0.15, r).mul(smoothstep(0, 0.3, q.y)).mul(smoothstep(1, 0.72, q.y)).mul(streif).mul(nah).mul(0.085)); })();
  const strahlenBauen = (gruppe, orte) => {
  const strahlen = new T.Group(), quer = V().crossVectors(SONNE, V(0, 1, 0)).normalize();
  for (const [x, z, b] of orte) { const g = new T.PlaneGeometry(b, 190), m = new T.Mesh(g, schein); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(quer, SONNE, V().crossVectors(quer, SONNE))); m.position.set(x, 0, z).addScaledVector(SONNE, 92); m.renderOrder = 2; strahlen.add(m); }
  gruppe.add(strahlen);
  };
  const staubBauen = (gruppe, N = 220) => { const g = new T.InstancedBufferGeometry(), f = new T.PlaneGeometry(2, 2); g.index = f.index; g.setAttribute('position', f.attributes.position); const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const w = zw(0, 6.283), d = 8 + 215 * Math.sqrt(rnd()); a.set([Math.sin(w) * d, zw(1, 62) * rnd() + 0.6, Math.cos(w) * d, rnd()], i * 4); }
    g.setAttribute('ga', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = N;
    const m = new T.NodeMaterial(); Object.assign(m, { lights: false, fog: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    const p = attribute('ga', 'vec4'), t = WELT.zeit, l = p.xyz.add(vec3(sin(t.mul(0.4).add(p.w.mul(40))), sin(t.mul(0.6).add(p.w.mul(70))).mul(0.6), sin(t.mul(0.33).add(p.w.mul(90)))).mul(1.4));
    m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(l, 1)).add(vec4(positionGeometry.xy.mul(0.09), 0, 0)));
    const q = varying(positionGeometry.xy), s = varying(sin(t.mul(1.1).add(p.w.mul(50))).mul(0.5).add(0.5)); m.colorNode = vec4(color(PALETTE.sonnlicht), smoothstep(1, 0.1, length(q)).mul(s).mul(0.7));
    const n = new T.Mesh(g, m); n.frustumCulled = false; n.renderOrder = 3; gruppe.add(n); };
  return { stamm, ast, ballen, maske, lage, laterne, banner, dreh, kerzen, bahn, strahlenBauen, staubBauen };
}
