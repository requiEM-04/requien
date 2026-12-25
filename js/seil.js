// Seil des Wurfhakens (v0.10): schießt aus der Hand, schlingert in Wellen, strafft sich mit einem kurzen Nachschwingen und
// schnellt beim Loslassen zur Hand zurück. Geflochtene Linie mit glühendem Kern, vorn ein kleiner Haken.
// Nur Bild: die Kraft des Seils rechnet steuerung.js.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=v0.17';
import { dunst, glut } from './stoffe.js?v=v0.17';

const { Fn, color, fract, mix, positionWorld, step, uv, vec4 } = T.TSL;
const N = 30, S = 5;            // Stücke entlang, Seiten
const WURF = 260;               // m/s: so schnell fliegt die Spitze
const _d = new T.Vector3(), _q = new T.Vector3(), _h = new T.Vector3(), _p = new T.Vector3(), _t = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), OBEN = new T.Vector3(0, 1, 0);

export class Seil {
  constructor(szene) {
    const g = this.g = new T.BufferGeometry(), n = (N + 1) * (S + 1), u = new Float32Array(n * 2), idx = [];
    this.pos = new T.BufferAttribute(new Float32Array(n * 3), 3); this.pos.setUsage(T.DynamicDrawUsage);
    for (let i = 0; i <= N; i++) for (let k = 0; k <= S; k++) u.set([i / N, k / S], (i * (S + 1) + k) * 2);
    for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) + k, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    this.uvA = new T.BufferAttribute(u, 2); this.uvA.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('uv', this.uvA); g.setIndex(idx);
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.side = T.DoubleSide;
    m.colorNode = Fn(() => {
      // Flechtung: schräge Streifen aus hellem Kern und dunklem Rand (u läuft in Metern)
      const f = step(0.34, fract(uv().x.mul(2.6).add(uv().y)));
      return vec4(dunst(mix(color(PALETTE.orange[2]), mix(color(PALETTE.orange[1]), color(PALETTE.orange[0]), 0.55).mul(1.55), f), positionWorld), 1);
    })();
    this.netz = new T.Mesh(g, m); this.netz.frustumCulled = false; this.netz.visible = false; szene.add(this.netz);
    // Haken an der Spitze: drei Klauen um einen Kern
    const k = this.kopf = new T.Group(), hell = glut(PALETTE.orange[0], 1.7), kern = new T.Mesh(new T.OctahedronGeometry(0.11, 0), hell); k.add(kern);
    const kl = new T.ConeGeometry(0.045, 0.34, 4); kl.translate(0, 0.17, 0); kl.rotateX(2.2);
    for (let i = 0; i < 3; i++) { const c = new T.Mesh(kl, hell); c.rotation.y = i / 3 * Math.PI * 2; k.add(c); }
    k.visible = false; szene.add(k);
    this.zustand = 'aus'; this.t = 0; this.a = new T.Vector3(); this.hand = new T.Vector3();
  }
  werfen(a) { this.a.copy(a); this.zustand = 'dran'; this.t = 0; this.kraft = 0; }
  los() { if (this.zustand !== 'dran') return; this.zustand = 'rueck'; this.t = 0; }

  // je Bild: hand = Griffpunkt der Figur, tempo der Figur (m/s) für das Zittern unter Last
  bild(dt, hand, kamera, tempo = 0) {
    this.hand.copy(hand);
    if (this.zustand === 'aus') { this.netz.visible = this.kopf.visible = false; return; }
    this.t += dt;
    const t = this.t, L = hand.distanceTo(this.a);
    let spitze = 1, welle = 0, dreh = 0, sack = 0, dicke = 1;
    if (this.zustand === 'dran') {
      const flug = Math.max(0.05, Math.min(0.15, L / WURF));
      spitze = Math.min(1, t / flug); spitze = 1 - (1 - spitze) ** 2;
      // Schlingern beim Wurf, danach strafft es sich und schwingt kurz nach
      const rest = Math.max(0, 1 - t / 0.42);
      welle = Math.min(1.1, L * 0.05) * rest * rest; dreh = t * 46;
      sack = L * 0.035 * rest;
      this.zittern = 0.16 * Math.exp(-Math.max(0, t - 0.3) * 6) * Math.sin(Math.max(0, t - 0.3) * 62) * (t > 0.3 ? 1 : 0) + Math.min(0.02, tempo * 0.0006) * Math.sin(t * 95);
    } else {
      const u = Math.min(1, t / 0.3);
      if (u >= 1) { this.zustand = 'aus'; this.netz.visible = this.kopf.visible = false; return; }
      spitze = 1 - u * u * (3 - 2 * u); welle = 0.55 * Math.sin(u * Math.PI); dreh = 14 - t * 40; sack = L * 0.05 * Math.sin(u * Math.PI); this.zittern = 0; dicke = 1 - 0.4 * u;
    }
    _d.subVectors(this.a, hand).multiplyScalar(spitze);
    const l = Math.max(0.01, _d.length()); _t.copy(_d).divideScalar(l);
    _q.crossVectors(_t, Math.abs(_t.y) > 0.96 ? _h.set(1, 0, 0) : OBEN).normalize(); _h.crossVectors(_q, _t);
    const P = (u, z) => {
      const h = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.8 || 0, w = u * 15 - dreh, r = welle * h;
      z.copy(hand).addScaledVector(_d, u).addScaledVector(_q, Math.cos(w) * r + (this.zittern || 0) * Math.sin(Math.PI * u)).addScaledVector(_h, Math.sin(w) * r * 0.7);
      z.y -= sack * 4 * u * (1 - u); return z;
    };
    const k = kamera.position, p = this.pos.array, uvs = this.uvA.array;
    for (let i = 0; i <= N; i++) {
      const u = i / N; P(u, _p);
      // weit weg nie dünner als etwa 1,5 Bildpunkte
      const r = Math.max(0.026, _p.distanceTo(k) * 0.00125) * dicke;
      P(Math.min(1, u + 0.02), _b); P(Math.max(0, u - 0.02), _a); _b.sub(_a).normalize();
      _a.crossVectors(_b, Math.abs(_b.y) > 0.96 ? _q : OBEN).normalize(); const hx = _a.y * _b.z - _a.z * _b.y, hy = _a.z * _b.x - _a.x * _b.z, hz = _a.x * _b.y - _a.y * _b.x;
      for (let j = 0; j <= S; j++) {
        const w = j / S * Math.PI * 2, c = Math.cos(w) * r, s = Math.sin(w) * r, o = (i * (S + 1) + j) * 3;
        p[o] = _p.x + _a.x * c + hx * s; p[o + 1] = _p.y + _a.y * c + hy * s; p[o + 2] = _p.z + _a.z * c + hz * s;
        uvs[(i * (S + 1) + j) * 2] = u * l;
      }
    }
    this.pos.needsUpdate = true; this.uvA.needsUpdate = true;
    this.netz.visible = true;
    this.kopf.visible = true; P(1, _p); this.kopf.position.copy(_p); this.kopf.quaternion.setFromUnitVectors(OBEN, _t);
  }
}
