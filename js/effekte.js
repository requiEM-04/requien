// Bewegungs-Effekte (v0.10), alle in der Welt statt als Ebene über dem Bild:
// - Windlinien: lange, spitz zulaufende Striche, die in der Luft stehen und an denen man vorbeizieht. Sie flackern nicht, zeigen
//   echte Tiefe und lassen einen Schlauch um den Weg frei.
// - Teilchen: Staub-Ballen in zwei harten Tönen, die sich von innen auflösen, und Keile (Funken, Windsplitter, Goldsplitter).
// - Ringe: dünne, unregelmäßig gebrochene Ringe für Landung, Doppelsprung, Dash, Loslassen und Sammeln.
// - Bänder: Luftfahnen an Händen und Füßen in Weiß und Eisblau.
// Jede Gruppe ist ein Zeichenaufruf; gerechnet wird auf der CPU in festen Feldern (nichts wird im Spiel neu angelegt).
// Farben nur aus farben.js: Wind weiß/eisblau, Bewegung orange, Sammeln gold, Staub in der Farbe der Karte.
import * as T from 'drei';
import { FARBEN, PALETTE } from './farben.js?v=v0.17';
import { rauschKarte } from './rauschbild.js?v=v0.17';
import { RUHE } from './ruhe.js?v=v0.17';

const { Fn, abs, atan, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, cos, cross, float, length, max, mix, normalize, positionGeometry, select, sin, smoothstep, step, texture, varying, vec2, vec3, vec4 } = T.TSL;
const farbe = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const F = { weiss: farbe(FARBEN.wind.kern), eis: farbe(FARBEN.wind.rand), orange: farbe(PALETTE.orange[1]), glut: farbe(PALETTE.orange[0]), gold: farbe(PALETTE.gold[1]), goldHell: farbe(PALETTE.gold[0]) };
const zuf = (a, b) => a + Math.random() * (b - a);

// Feld aus Instanzen: feste Zahl, Attribute zu je vier Werten, lebende Einträge stehen vorn
class Feld {
  constructor(szene, zahl, namen, form, stoff, ordnung = 3) {
    this.zahl = zahl; this.namen = namen; this.n = 0;
    const g = this.g = new T.InstancedBufferGeometry(); g.index = form.index; g.setAttribute('position', form.attributes.position);
    this.a = {};
    for (const k of namen) { const b = new T.InstancedBufferAttribute(new Float32Array(zahl * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); this.a[k] = b; }
    g.instanceCount = 1;
    this.netz = new T.Mesh(g, stoff); this.netz.frustumCulled = false; this.netz.renderOrder = ordnung; szene.add(this.netz);
  }
  fertig(n) { this.netz.visible = n > 0; if (!n) return; this.g.instanceCount = n; for (const k of this.namen) this.a[k].needsUpdate = true; }
}

const flaeche = (sx = 1, sy = 1) => new T.PlaneGeometry(2, 2, sx, sy);
function grundstoff() { const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.transparent = true; m.depthWrite = false; m.side = T.DoubleSide; return m; }

// ---------- Teilchen ----------
function teilchenStoff() {
  const m = grundstoff(), a = attribute('pa', 'vec4'), b = attribute('pb', 'vec4'), c = attribute('pc', 'vec4'), d = attribute('pd', 'vec4');
  // pa = Lage + Größe, pb = Richtung + Länge, pc = (Alter 0…1, Art 0 Ballen / 1 Keil, Zufall, Deckkraft), pd = Farbe + Leuchten
  const q0 = positionGeometry.xy, w = c.z.mul(6.283).add(c.x.mul(c.z.sub(0.5)).mul(2.4));
  const q = vec2(q0.x.mul(cos(w)).sub(q0.y.mul(sin(w))), q0.x.mul(sin(w)).add(q0.y.mul(cos(w))));
  const mitte = cameraViewMatrix.mul(vec4(a.xyz, 1));
  const ballen = mitte.add(vec4(q.mul(a.w), 0, 0));
  const zu = normalize(cameraPosition.sub(a.xyz)), quer = normalize(cross(b.xyz, zu).add(vec3(0.0001, 0, 0)));
  const keil = cameraViewMatrix.mul(vec4(a.xyz.add(b.xyz.mul(q0.y.mul(b.w))).add(quer.mul(q0.x.mul(a.w))), 1));
  m.vertexNode = cameraProjectionMatrix.mul(select(c.y.greaterThan(0.5), keil, ballen));
  const vq = varying(q0), vc = varying(c), vd = varying(d), oben = varying(q.y);
  m.colorNode = Fn(() => {
    const n = texture(rauschKarte(), vq.mul(0.17).add(vec2(vc.z.mul(3.1), vc.z.mul(7.7)))).rg;
    const r = length(vq), alter = vc.x;
    // Ballen: runde, gebeulte Form, löst sich mit dem Alter von den Rändern und durch Löcher auf
    const form = float(0.94).sub(r).add(n.y.sub(0.5).mul(1.1)).sub(alter.mul(alter).mul(0.6)).sub(alter.mul(0.35)), aB = smoothstep(0.04, 0.08, form).mul(step(r, 1));
    const ton = smoothstep(0.0, 0.05, oben.mul(0.55).add(n.x.sub(0.5)).add(form.mul(0.3)).sub(0.05));
    const cB = mix(vd.rgb.mul(0.56), vd.rgb, ton);
    // Keil: Spitze vorn, hinten auslaufend, weißer Kern
    const y = vq.y, breite = select(y.greaterThan(0.35), float(1).sub(y).div(0.65), y.add(1).div(1.35)), aK = step(abs(vq.x), breite.mul(float(1).sub(alter.mul(0.5))));
    const cK = mix(vd.rgb, vec3(1), step(abs(vq.x), breite.mul(0.34)).mul(0.8)).mul(vd.a.add(1));
    const k = step(0.5, vc.y);
    return vec4(mix(cB, cK, k), mix(aB, aK, k).mul(vc.w));
  })();
  return m;
}
// ---------- Ringe ----------
function ringStoff() {
  const m = grundstoff(), a = attribute('ra', 'vec4'), dq = attribute('rb', 'vec4'), c = attribute('rc', 'vec4'), d = attribute('rd', 'vec4');
  // ra = Lage + Radius, rb = Drehung (Quaternion), rc = (Alter, Dicke, Zufall, Deckkraft), rd = Farbe + Leuchten
  const v = vec3(positionGeometry.xy.mul(a.w), 0), g = v.add(cross(dq.xyz, cross(dq.xyz, v).add(v.mul(dq.w))).mul(2));
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(a.xyz.add(g), 1)));
  const q = varying(positionGeometry.xy), vc = varying(c), vd = varying(d);
  m.colorNode = Fn(() => {
    const r = length(q), w = atan(q.y, q.x).div(6.2832), n = texture(rauschKarte(), vec2(w.mul(0.9).add(vc.z), vc.z.mul(3.3))).r, fein = texture(rauschKarte(), vec2(w.mul(3.0).add(vc.z), 0.3)).g;
    const aussen = float(0.97).sub(fein.mul(0.05)), dicke = vc.y.mul(float(1).sub(vc.x)).mul(n.mul(1.5).add(0.25));
    const auf = step(aussen.sub(dicke), r).mul(step(r, aussen)), bruch = step(vc.x.mul(vc.x).mul(0.62).add(0.12), n);
    const kern = step(aussen.sub(dicke.mul(0.62)), r).mul(step(r, aussen.sub(dicke.mul(0.22))));
    return vec4(mix(vd.rgb, vec3(1), kern.mul(0.32)).mul(vd.a.add(1)), auf.mul(bruch).mul(vc.w));
  })();
  return m;
}
// ---------- Windlinien ----------
function linienStoff() {
  const m = grundstoff(), a = attribute('la', 'vec4'), b = attribute('lb', 'vec4'), c = attribute('lc', 'vec4');
  // la = Mitte + halbe Länge, lb = Richtung + halbe Breite, lc = (Deckkraft, Zufall, Bogen, Art)
  const x = positionGeometry.x, y = positionGeometry.y, zu = normalize(cameraPosition.sub(a.xyz)), quer = normalize(cross(b.xyz, zu).add(vec3(0.0001, 0, 0)));
  const schmal = float(1).sub(x.mul(x)).pow(0.8), weg = length(cameraPosition.sub(a.xyz)), breit = max(b.w, weg.mul(0.0013));
  const p = a.xyz.add(b.xyz.mul(x.mul(a.w))).add(quer.mul(y.mul(breit).mul(schmal))).add(quer.mul(sin(x.mul(1.7).add(c.y.mul(6))).mul(c.z)));
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p, 1)));
  const vx = varying(x), vy = varying(y), vc = varying(c), nah = varying(smoothstep(1.2, 3.4, weg));
  m.colorNode = Fn(() => {
    const kern = step(abs(vy), 0.42);
    return vec4(mix(vec3(...F.eis), vec3(1), kern), vc.x.mul(mix(float(0.45), float(1), kern)).mul(nah).mul(smoothstep(1, 0.7, abs(vx))));
  })();
  return m;
}
// ---------- Bänder (Luftfahnen) ----------
const BN = 14;
class Baender {
  constructor(szene, namen) {
    const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.transparent = true; m.depthWrite = false; m.side = T.DoubleSide;
    this.st = T.TSL.uniform(0); this.rand = T.TSL.uniform(new T.Vector3(...F.eis));
    const u = T.TSL.uv();
    m.colorNode = Fn(() => {
      const v = abs(u.y.mul(2).sub(1)), n = texture(rauschKarte(), vec2(u.x.mul(0.35), u.y.mul(0.08))).r;
      const auf = step(v, float(1).sub(u.x).mul(0.9).add(0.1)).mul(step(u.x.mul(0.75), n.add(0.18)));
      return vec4(mix(this.rand, vec3(1), step(v, float(0.42).mul(float(1).sub(u.x)))), auf.mul(this.st).mul(float(1).sub(u.x.mul(0.6))));
    })();
    this.b = namen.map(name => {
      const g = new T.BufferGeometry(), pos = new Float32Array(BN * 6), uv = new Float32Array(BN * 4), idx = [];
      for (let i = 0; i < BN; i++) { uv.set([i / (BN - 1), 0, i / (BN - 1), 1], i * 4); if (i < BN - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.attributes.position.setUsage(T.DynamicDrawUsage); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
      const netz = new T.Mesh(g, m); netz.frustumCulled = false; netz.renderOrder = 2; szene.add(netz);
      return { name, netz, pos, p: [], dick: name.startsWith('Foot') ? 0.7 : 1 };
    });
    this._p = new T.Vector3(); this._t = new T.Vector3(); this._s = new T.Vector3(); this.staerke = 0; this.zeit = 0;
  }
  bild(dt, ziel, kamera, held, alterMax = 0.2) {
    this.zeit += dt; this.staerke += (ziel - this.staerke) * Math.min(1, dt * (ziel > this.staerke ? 12 : 5)); this.st.value = Math.min(0.75, this.staerke * 0.75);
    const an = this.staerke > 0.03, k = kamera.position;
    for (const B of this.b) {
      if (!an) { B.netz.visible = false; B.p.length = 0; continue; }
      const p = held.punkt(B.name, this._p); if (!p) { B.netz.visible = false; continue; }
      B.p.unshift({ x: p.x, y: p.y, z: p.z, t: this.zeit });
      while (B.p.length > 40 || (B.p.length > 2 && this.zeit - B.p.at(-1).t > alterMax)) B.p.pop();
      const P = B.p, n = P.length; B.netz.visible = n > 2; if (n <= 2) continue;
      for (let i = 0; i < BN; i++) {
        const q = i / (BN - 1) * (n - 1), j = Math.min(n - 2, Math.floor(q)), f = q - j, A = P[j], C = P[j + 1];
        const x = A.x + (C.x - A.x) * f, y = A.y + (C.y - A.y) * f, z = A.z + (C.z - A.z) * f;
        const s = this._s.set(x - k.x, y - k.y, z - k.z).cross(this._t.set(A.x - C.x, A.y - C.y, A.z - C.z)), l = s.length() || 1, w = (0.02 + 0.028 * i / BN) * Math.min(1, this.staerke * 1.4) * B.dick;
        s.multiplyScalar(w / l); B.pos.set([x + s.x, y + s.y, z + s.z, x - s.x, y - s.y, z - s.z], i * 6);
      }
      B.netz.geometry.attributes.position.needsUpdate = true;
    }
  }
}

const _q = new T.Quaternion(), _v = new T.Vector3(), _w = new T.Vector3(), Z = new T.Vector3(0, 0, 1), BODEN = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2);

export class Effekte {
  constructor(szene, { staub = PALETTE.wolke[0] } = {}) {
    this.staubF = farbe(staub);
    this.teile = new Feld(szene, 420, ['pa', 'pb', 'pc', 'pd'], flaeche(), teilchenStoff(), 3); this.T = Array.from({ length: 420 }, () => ({ an: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, zieh: 0, t: 0, d: 1, r: 0, r2: 0, l: 0, art: 0, s: 0, a: 1, f: F.weiss, glut: 0 })); this.ti = 0;
    this.ringe = new Feld(szene, 24, ['ra', 'rb', 'rc', 'rd'], flaeche(), ringStoff(), 2); this.R = Array.from({ length: 24 }, () => ({ an: false, p: new T.Vector3(), q: new T.Quaternion(), v: new T.Vector3(), t: 0, d: 1, r0: 0, r1: 1, dicke: 0.1, a: 1, s: 0, f: F.weiss, glut: 0 })); this.ri = 0;
    this.linien = new Feld(szene, 170, ['la', 'lb', 'lc'], flaeche(10, 1), linienStoff(), 4); this.L = Array.from({ length: 170 }, () => ({ an: false, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 1, l: 1, b: 0.02, t: 0, d: 1, a: 1, s: 0, c: 0 })); this.li = 0;
    this.baender = new Baender(szene, ['WristL', 'WristR', 'FootL', 'FootR']);
    this.linienRest = 0; this.staubRest = 0; this.funkenRest = 0; this.st = 0; this.seilT = 0; this.fussAlt = { FootL: 1, FootR: 1 }; this._p = new T.Vector3();
  }
  goldeneFahnen() { this.baender.rand.value.set(...F.gold).multiplyScalar(1.3); }   // Belohnung (funde.js)
  get zahl() { return this.T.reduce((n, t) => n + (t.an ? 1 : 0), 0); }

  // ---------- Bausteine ----------
  ballen(x, y, z, vx, vy, vz, r, d, { a = 0.8, f = this.staubF, wachs = 2.0, zieh = 3.2, g = -0.4 } = {}) {
    const t = this.T[this.ti++ % this.T.length]; Object.assign(t, { an: true, x, y, z, vx, vy, vz, g, zieh, t: 0, d, r, r2: r * wachs, l: 0, art: 0, s: Math.random(), a, f, glut: 0 });
  }
  keil(x, y, z, vx, vy, vz, r, l, d, { a = 1, f = F.weiss, glut = 0.4, g = 9, zieh = 0.6 } = {}) {
    const t = this.T[this.ti++ % this.T.length]; Object.assign(t, { an: true, x, y, z, vx, vy, vz, g, zieh, t: 0, d, r, r2: r * 0.3, l, art: 1, s: Math.random(), a, f, glut });
  }
  ring(p, q, r0, r1, d, { dicke = 0.2, a = 0.85, f = F.weiss, glut = 0.1, v = null } = {}) {
    const t = this.R[this.ri++ % this.R.length]; t.an = true; t.p.copy(p); t.q.copy(q); if (v) t.v.copy(v); else t.v.set(0, 0, 0); t.t = 0; t.d = d; t.r0 = r0; t.r1 = r1; t.dicke = dicke; t.a = a; t.f = f; t.glut = glut; t.s = Math.random();
  }
  linie(x, y, z, dx, dy, dz, l, b, d, a = 0.7) { const t = this.L[this.li++ % this.L.length]; Object.assign(t, { an: true, x, y, z, dx, dy, dz, l, b, t: 0, d, a, s: Math.random(), c: zuf(-0.12, 0.12) }); }

  // ---------- Ereignisse ----------
  absprung(p, v, st = 0.5) {
    const n = 5 + Math.round(st * 4);
    for (let i = 0; i < n; i++) { const w = i / n * 6.283 + zuf(-0.3, 0.3), s = zuf(1.4, 2.6) * (0.7 + st); this.ballen(p.x + Math.cos(w) * 0.2, p.y + 0.08, p.z + Math.sin(w) * 0.2, Math.cos(w) * s - v.x * 0.06, zuf(0.2, 0.8), Math.sin(w) * s - v.z * 0.06, zuf(0.12, 0.2), zuf(0.32, 0.5), { a: 0.7 }); }
    this.ring(_v.set(p.x, p.y + 0.05, p.z), BODEN, 0.25, 0.9 + st * 0.7, 0.3, { dicke: 0.14, a: 0.5, f: F.eis, glut: 0 });
  }
  doppel(p) {
    this.ring(_v.set(p.x, p.y + 0.1, p.z), BODEN, 0.3, 1.7, 0.36, { dicke: 0.2, a: 0.85, f: F.eis, glut: 0.1 });
    for (let i = 0; i < 9; i++) { const w = i / 9 * 6.283, c = Math.cos(w), s = Math.sin(w); this.keil(p.x + c * 0.35, p.y + 0.15, p.z + s * 0.35, c * 5.5, -4.5, s * 5.5, 0.035, 0.34, 0.24, { f: F.eis, g: 0, zieh: 4, a: 0.9 }); }
  }
  // st 0 … 1 nach Aufprall
  landung(p, v, st) {
    const n = 7 + Math.round(st * 15);
    for (let i = 0; i < n; i++) { const w = i / n * 6.283 + zuf(-0.2, 0.2), s = zuf(2.4, 4.6) * (0.6 + st * 1.1); this.ballen(p.x + Math.cos(w) * 0.3, p.y + 0.1, p.z + Math.sin(w) * 0.3, Math.cos(w) * s + v.x * 0.22, zuf(0.3, 1.2 + st), Math.sin(w) * s + v.z * 0.22, zuf(0.15, 0.24) * (0.9 + st * 0.7), zuf(0.4, 0.7) * (0.8 + st * 0.4), { a: 0.85, zieh: 4.6 }); }
    this.ring(_v.set(p.x, p.y + 0.06, p.z), BODEN, 0.4, 1.8 + st * 3.6, 0.34 + st * 0.2, { dicke: 0.15 - 0.05 * st, a: 0.5 + st * 0.2, f: F.eis, glut: 0 });
    if (st > 0.45) this.ring(_v, BODEN, 0.2, 1.1 + st * 1.9, 0.3, { dicke: 0.13, a: 0.6, f: F.weiss, glut: 0 });
    if (st > 0.35) for (let i = 0; i < 12; i++) { const w = zuf(0, 6.283), s = zuf(4, 9); this.keil(p.x, p.y + 0.12, p.z, Math.cos(w) * s, zuf(1.5, 5), Math.sin(w) * s, 0.03, 0.22, zuf(0.25, 0.45), { f: this.staubF, glut: 0, g: 16 }); }
  }
  // d = waagrechte Richtung (normiert)
  dash(p, d, st = 1) {
    _q.setFromUnitVectors(Z, _w.set(d.x, 0, d.z)); _v.set(p.x + d.x * 0.5, p.y + 1.0, p.z + d.z * 0.5);
    this.ring(_v, _q, 0.3, 1.9 * st, 0.32, { dicke: 0.2, a: 0.85, f: F.eis, glut: 0.1 });
    this.ring(_v.addScaledVector(_w, 0.9), _q, 0.2, 1.15 * st, 0.26, { dicke: 0.24, a: 0.75 });
    for (let i = 0; i < 12; i++) { const w = zuf(0, 6.283), r = zuf(0.5, 1.3), qx = -d.z * Math.cos(w) * r, qy = Math.sin(w) * r, qz = d.x * Math.cos(w) * r; this.linie(p.x + qx - d.x * zuf(0, 2), p.y + 1 + qy, p.z + qz - d.z * zuf(0, 2), d.x, 0, d.z, zuf(0.9, 2.2), zuf(0.012, 0.026), zuf(0.16, 0.3), 0.85); }
  }
  // Loslassen am Seil: v = Geschwindigkeit in 3D; perfekt = im besten Moment
  loslassen(p, v, perfekt) {
    const l = Math.hypot(v.x, v.y, v.z) || 1, d = _w.set(v.x / l, v.y / l, v.z / l); _q.setFromUnitVectors(Z, d); _v.set(p.x, p.y + 0.9, p.z);
    this.ring(_v, _q, 0.4, perfekt ? 2.9 : 1.7, perfekt ? 0.42 : 0.3, { dicke: perfekt ? 0.15 : 0.18, a: 0.9, f: perfekt ? F.orange : F.weiss, glut: perfekt ? 0.45 : 0 });
    if (perfekt) {
      this.ring(_v.addScaledVector(d, 1.2), _q, 0.3, 1.8, 0.36, { dicke: 0.14, a: 0.85, f: F.eis, glut: 0.1 });
      for (let i = 0; i < 16; i++) { const w = i / 16 * 6.283, s = zuf(5, 8); _v.set(Math.cos(w), Math.sin(w), 0).applyQuaternion(_q); this.keil(p.x, p.y + 0.9, p.z, _v.x * s + v.x * 0.45, _v.y * s + v.y * 0.45, _v.z * s + v.z * 0.45, 0.04, 0.4, zuf(0.25, 0.4), { f: F.orange, glut: 0.9, g: 2, zieh: 2.5 }); }
    }
  }
  wandsprung(p, n) {
    _q.setFromUnitVectors(Z, _w.set(n.x, 0, n.z)); _v.set(p.x - n.x * 0.25, p.y + 0.5, p.z - n.z * 0.25);
    this.ring(_v, _q, 0.2, 1.2, 0.3, { dicke: 0.3, a: 0.85 });
    for (let i = 0; i < 7; i++) { const s = zuf(-2, 2); this.ballen(_v.x, _v.y + zuf(-0.3, 0.3), _v.z, n.x * zuf(1, 2.6) - n.z * s, zuf(-1, 1.6), n.z * zuf(1, 2.6) + n.x * s, zuf(0.12, 0.2), zuf(0.3, 0.5)); }
  }
  // Eintauchen ins Wolkenmeer: Wolken schlagen rund um die Figur hoch
  wolkenbruch(p, v) {
    for (let i = 0; i < 34; i++) { const w = zuf(0, 6.283), r = zuf(0.3, 2.4), s = zuf(2, 7); this.ballen(p.x + Math.cos(w) * r, p.y - zuf(0, 3), p.z + Math.sin(w) * r, Math.cos(w) * s + v.x * 0.3, zuf(-6, 6), Math.sin(w) * s + v.z * 0.3, zuf(0.5, 1.1), zuf(0.6, 1.1), { a: 0.8, zieh: 2.4 }); }
    this.ring(_v.set(p.x, p.y - 1, p.z), BODEN, 1, 7, 0.55, { dicke: 0.1, a: 0.5, f: F.eis });
  }
  gold(p) {
    for (let i = 0; i < 22; i++) { const w = zuf(0, 6.283), h = zuf(-0.6, 1), c = Math.sqrt(1 - Math.min(1, h * h)), s = zuf(3, 7.5); this.keil(p.x, p.y, p.z, Math.cos(w) * c * s, h * s + 1, Math.sin(w) * c * s, zuf(0.035, 0.07), zuf(0.14, 0.32), zuf(0.35, 0.7), { f: Math.random() < 0.4 ? F.goldHell : F.gold, glut: 0.7, g: 6, zieh: 3 }); }
    this.zurKamera = this.zurKamera || new T.Quaternion();
    this.ring(p, this.zurKamera, 0.3, 2.0, 0.4, { dicke: 0.16, a: 0.95, f: F.gold, glut: 0.35 });
    this.ring(p, this.zurKamera, 0.2, 1.2, 0.3, { dicke: 0.18, a: 0.9, f: F.goldHell, glut: 0.4 });
  }

  // ---------- je Bild ----------
  // z: { held, fuss, v (waagrecht), vy, boden, slide, wand (Laufwand-Zustand), gleiten, gleitR, dash, seil, kamera, an }
  bild(dt, z) {
    const ruhe = Math.min(1, RUHE.wackelF), v3 = Math.hypot(z.v.x, z.v.z, z.boden ? 0 : z.vy), vh = Math.hypot(z.v.x, z.v.z), f = z.fuss, k = z.kamera.position;
    (this.zurKamera = this.zurKamera || new T.Quaternion()).copy(z.kamera.quaternion);
    const dx = v3 > 0.5 ? z.v.x / v3 : 0, dy = v3 > 0.5 && !z.boden ? z.vy / v3 : 0, dz = v3 > 0.5 ? z.v.z / v3 : 1;
    // Windlinien: ab 9 m/s, voll ab 24; stehen in der Luft vor der Figur, in einem Schlauch mit freier Mitte
    const st = z.an ? Math.max(0, Math.min(1, (v3 - 9) / 15)) * ruhe : 0; this.st += (st - this.st) * Math.min(1, dt * 5);
    if (this.st > 0.03) {
      this.linienRest += dt * (14 + 150 * this.st);
      while (this.linienRest >= 1) {
        this.linienRest -= 1;
        const w = zuf(0, 6.283), r = 1.9 + Math.sqrt(Math.random()) * 7.5, vor = zuf(4, 14 + v3 * 0.75);
        _v.set(dx, dy, dz); const qx = _w.crossVectors(_v, Math.abs(dy) > 0.95 ? Z : T.Object3D.DEFAULT_UP).normalize(), hx = qx.y * dz - qx.z * dy, hy = qx.z * dx - qx.x * dz, hz = qx.x * dy - qx.y * dx;
        const c = Math.cos(w) * r, s = Math.sin(w) * r, y = f.y + 1 + dy * vor + qx.y * c + hy * s;
        if (z.boden && y < f.y + 0.25) continue;
        this.linie(f.x + dx * vor + qx.x * c + hx * s, y, f.z + dz * vor + qx.z * c + hz * s, dx, dy, dz, (0.7 + v3 * 0.075) * zuf(0.6, 1.3), zuf(0.011, 0.026), zuf(0.35, 0.6), zuf(0.45, 1) * (0.35 + 0.65 * this.st));
      }
    }
    // Staub: Schritte beim schnellen Lauf, dichte Fahne im Slide, kurze Tupfer an der Lauf-Wand
    if ((z.boden && !z.slide && vh > 1.2) || z.wand) for (const n of ['FootL', 'FootR']) {
      const p = z.held.punkt(n, this._p); if (!p) continue; const h = p.y - f.y;
      if (h < 0.14 && this.fussAlt[n] >= 0.14) {
        z.beiSchritt?.(n === 'FootR', z.wand ? 14 : vh);
        if (vh > 8 && !z.wand) for (let i = 0; i < (vh > 14 ? 3 : 2); i++) this.ballen(p.x + zuf(-0.1, 0.1), f.y + 0.08, p.z + zuf(-0.1, 0.1), -z.v.x * 0.10 + zuf(-0.9, 0.9), zuf(0.5, 1.3), -z.v.z * 0.10 + zuf(-0.9, 0.9), zuf(0.06, 0.11) + vh * 0.002, zuf(0.28, 0.46), { a: 0.55 });
      }
      this.fussAlt[n] = h;
    } else this.fussAlt.FootL = this.fussAlt.FootR = 1;
    if ((z.slide && z.boden) || z.wand) {
      this.staubRest += dt * (z.slide ? 58 : 20);
      while (this.staubRest >= 1) {
        this.staubRest -= 1;
        if (z.wand) { const n = z.wand.w.n; this.ballen(f.x - n.x * 0.25, f.y + zuf(0, 0.3), f.z - n.z * 0.25, n.x * zuf(0.5, 1.6) - z.v.x * 0.05, zuf(-0.6, 1), n.z * zuf(0.5, 1.6) - z.v.z * 0.05, zuf(0.08, 0.14), zuf(0.25, 0.42), { a: 0.6 }); if (Math.random() < 0.45) this.keil(f.x - n.x * 0.26, f.y + 0.05, f.z - n.z * 0.26, n.x * zuf(1, 3) - z.v.x * 0.2, zuf(0.5, 3), n.z * zuf(1, 3) - z.v.z * 0.2, 0.02, 0.16, zuf(0.15, 0.3), { f: F.orange, glut: 0.9 }); }
        else { const s = (Math.random() < 0.5 ? -1 : 1) * zuf(0.8, 3.6); this.ballen(f.x + dx * 0.4 - dz * s * 0.08, f.y + 0.06, f.z + dz * 0.4 + dx * s * 0.08, z.v.x * 0.35 - dz * s, zuf(0.3, 1.5), z.v.z * 0.35 + dx * s, zuf(0.07, 0.15), zuf(0.3, 0.6), { a: 0.6, wachs: 2.6 }); }
      }
    }
    // Gleiten: Funken sprühen nach hinten und zur Seite
    if (z.gleiten) {
      const r = z.gleitR, t = z.gleiten.tempo; this.funkenRest += dt * Math.min(130, 40 + t * 3.4);
      while (this.funkenRest >= 1) { this.funkenRest -= 1; const s = zuf(-3.4, 3.4), h = zuf(2, 7); this.keil(f.x + zuf(-0.1, 0.1), f.y + 0.02, f.z + zuf(-0.1, 0.1), r.x * (t * 0.45 - h) - r.z * s, r.y * t * 0.4 + zuf(0.6, 4), r.z * (t * 0.45 - h) + r.x * s, zuf(0.012, 0.026), zuf(0.1, 0.3), zuf(0.2, 0.5), { f: Math.random() < 0.3 ? F.glut : F.orange, glut: 1.1, g: 13, zieh: 0.8 }); }
    }
    // Bänder: im Flug, am Seil, an der Wand und beim Dash; am Boden erst bei hohem Tempo
    const flug = !z.boden; this.seilT = z.seil ? this.seilT + dt : 0;   // beim Wurf rudert der Arm: erst danach ziehen Bänder
    const bz = z.dash ? 1 : z.seil ? Math.max(0, Math.min(1, (v3 - 8) / 9)) * Math.min(1, Math.max(0, this.seilT - 0.25) * 4) : flug ? Math.max(0, Math.min(1, (v3 - 7) / 9)) : Math.max(0, Math.min(1, (vh - 12) / 8));
    this.baender.bild(dt, z.an === false ? 0 : bz * (0.4 + 0.6 * ruhe), z.kamera, z.held, z.seil || z.dash ? 0.26 : 0.17);
    this.rechnen(dt);
  }
  rechnen(dt) {
    let n = 0; { const { pa, pb, pc, pd } = this.teile.a, A = pa.array, B = pb.array, C = pc.array, D = pd.array;
      for (const t of this.T) {
        if (!t.an) continue; t.t += dt; const u = t.t / t.d; if (u >= 1) { t.an = false; continue; }
        const br = Math.exp(-t.zieh * dt); t.vx *= br; t.vz *= br; t.vy = t.vy * br - t.g * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt;
        const o = n * 4, w = 1 - (1 - u) ** 2.2, l = Math.hypot(t.vx, t.vy, t.vz) || 1;
        A[o] = t.x; A[o + 1] = t.y; A[o + 2] = t.z; A[o + 3] = t.r + (t.r2 - t.r) * (t.art ? u : w);
        B[o] = t.vx / l; B[o + 1] = t.vy / l; B[o + 2] = t.vz / l; B[o + 3] = t.l * (1 - u * 0.6) * Math.min(1.6, 0.5 + l * 0.08);
        C[o] = u; C[o + 1] = t.art; C[o + 2] = t.s; C[o + 3] = t.a; D[o] = t.f[0]; D[o + 1] = t.f[1]; D[o + 2] = t.f[2]; D[o + 3] = t.glut; n++;
      } this.teile.fertig(n); }
    n = 0; { const { ra, rb, rc, rd } = this.ringe.a;
      for (const t of this.R) {
        if (!t.an) continue; t.t += dt; const u = t.t / t.d; if (u >= 1) { t.an = false; continue; }
        t.p.addScaledVector(t.v, dt); ra.setXYZW(n, t.p.x, t.p.y, t.p.z, t.r0 + (t.r1 - t.r0) * (1 - (1 - u) ** 3)); rb.setXYZW(n, t.q.x, t.q.y, t.q.z, t.q.w); rc.setXYZW(n, u, t.dicke, t.s, t.a * (RUHE.sanft ? 0.7 : 1)); rd.setXYZW(n, t.f[0], t.f[1], t.f[2], t.glut * (RUHE.sanft ? 0.4 : 1)); n++;
      } this.ringe.fertig(n); }
    n = 0; { const { la, lb, lc } = this.linien.a;
      for (const t of this.L) {
        if (!t.an) continue; t.t += dt; const u = t.t / t.d; if (u >= 1) { t.an = false; continue; }
        const auf = Math.sin(u * Math.PI); la.setXYZW(n, t.x, t.y, t.z, t.l * (0.55 + 0.45 * auf)); lb.setXYZW(n, t.dx, t.dy, t.dz, t.b); lc.setXYZW(n, t.a * auf, t.s, t.c, 0); n++;
      } this.linien.fertig(n); }
  }
  // vor dem ersten Klick einmal alles zeigen, damit die Shader fertig sind
  vorwaermen(p) { this.landung(p, { x: 0, z: 0 }, 1); this.dash(p, { x: 0, z: 1 }); this.rechnen(0.05); }
  leeren() { for (const l of [this.T, this.R, this.L]) for (const t of l) t.an = false; this.rechnen(0); }
}
