// Seil des Greifhakens: schießt aus dem Werfer am Handgelenk, schlingert in Wellen, strafft sich mit einem kurzen Nachschwingen und
// schnellt beim Loslassen zurück. Geflochtene Linie mit glühendem Kern, vorn ein eiserner Greifhaken mit drei Armen: im Flug
// angelegt, beim Aufschlag springen die Arme auf und krallen sich fest, beim Einholen klappen sie wieder zu.
// Nur Bild: die Kraft des Seils rechnet steuerung.js.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=r0.2';
import { dunst, glut, toon } from './stoffe.js?v=r0.2';

const { Fn, color, fract, mix, positionWorld, smoothstep, uv, vec4 } = T.TSL;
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
      const w = fract(uv().x.mul(5.2).add(uv().y.mul(2))).sub(0.5).abs().mul(2), f = smoothstep(0.02, 0.5, w);
      return vec4(dunst(mix(color(PALETTE.orange[2]), mix(color(PALETTE.orange[1]), color(PALETTE.orange[0]), 0.35).mul(1.12), f), positionWorld), 1);
    })();
    this.netz = new T.Mesh(g, m); this.netz.frustumCulled = false; this.netz.visible = false; szene.add(this.netz);
    const k = this.kopf = greifhaken(); this.arme = k.userData.arme; this.offen = 0; this.offenV = 0; this.laenge = 0;
    k.visible = false; szene.add(k);
    this.zustand = 'aus'; this.t = 0; this.a = new T.Vector3(); this.hand = new T.Vector3();
  }
  werfen(a) { this.a.copy(a); this.zustand = 'dran'; this.t = 0; this.kraft = 0; }
  los() { if (this.zustand !== 'dran') return; this.zustand = 'rueck'; this.t = 0; }

  // je Bild: hand = Griffpunkt der Figur, tempo der Figur (m/s) für das Zittern unter Last
  bild(dt, hand, kamera, tempo = 0) {
    this.hand.copy(hand);
    if (this.zustand === 'aus') { this.netz.visible = this.kopf.visible = false; this.laenge = 0; return; }
    this.t += dt;
    const t = this.t, L = hand.distanceTo(this.a);
    let spitze = 1, welle = 0, dreh = 0, sack = 0, dicke = 1, auf = 0;
    if (this.zustand === 'dran') {
      const flug = Math.max(0.05, Math.min(0.15, L / WURF));
      spitze = Math.min(1, t / flug); auf = spitze >= 1 ? 1 : 0; spitze = 1 - (1 - spitze) ** 2;
      // Schlingern beim Wurf, danach strafft es sich und schwingt kurz nach
      const rest = Math.max(0, 1 - t / 0.42);
      welle = Math.min(1.1, L * 0.05) * rest * rest; dreh = t * 46;
      sack = L * 0.035 * rest;
      this.zittern = 0.16 * Math.exp(-Math.max(0, t - 0.3) * 6) * Math.sin(Math.max(0, t - 0.3) * 62) * (t > 0.3 ? 1 : 0) + Math.min(0.02, tempo * 0.0006) * Math.sin(t * 95);
    } else {
      const u = Math.min(1, t / 0.3);
      if (u >= 1) { this.zustand = 'aus'; this.netz.visible = this.kopf.visible = false; this.laenge = 0; return; }
      spitze = 1 - u * u * (3 - 2 * u); welle = 0.55 * Math.sin(u * Math.PI); dreh = 14 - t * 40; sack = L * 0.05 * Math.sin(u * Math.PI); this.zittern = 0; dicke = 1 - 0.4 * u;
    }
    _d.subVectors(this.a, hand).multiplyScalar(spitze);
    let l = this.laenge = Math.max(0.01, _d.length()); _t.copy(_d).divideScalar(l);
    _q.crossVectors(_t, Math.abs(_t.y) > 0.96 ? _h.set(1, 0, 0) : OBEN).normalize(); _h.crossVectors(_q, _t);
    // das Seil endet in der Öse, der Haken selbst sitzt mit der Spitze am Halt (nahe am Werfer so groß wie der gefaltete, unterwegs größer,
    // weit weg nie kleiner als ein paar Bildpunkte)
    const k = kamera.position; _p.copy(hand).add(_d); const gross = Math.min(1, 0.42 + l * 0.12) * Math.max(1, _p.distanceTo(k) * 0.026); this.kopf.position.copy(_p); this.kopf.scale.setScalar(gross);
    { const kurz = Math.max(0.05, 1 - 0.36 * gross / l); _d.multiplyScalar(kurz); l *= kurz; }
    const P = (u, z) => {
      const h = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.8 || 0, w = u * 15 - dreh, r = welle * h;
      z.copy(hand).addScaledVector(_d, u).addScaledVector(_q, Math.cos(w) * r + (this.zittern || 0) * Math.sin(Math.PI * u)).addScaledVector(_h, Math.sin(w) * r * 0.7);
      z.y -= sack * 4 * u * (1 - u); return z;
    };
    const p = this.pos.array, uvs = this.uvA.array;
    for (let i = 0; i <= N; i++) {
      const u = i / N; P(u, _p);
      // weit weg nie dünner als etwa 1,5 Bildpunkte
      const r = Math.max(0.017, _p.distanceTo(k) * 0.00125) * dicke;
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
    this.kopf.visible = true; this.kopf.quaternion.setFromUnitVectors(OBEN, _t);
    // Arme an Federn: springen beim Aufschlag mit kurzem Nachfedern auf
    for (let i = 0, m = Math.max(1, Math.ceil(dt / 0.006)), h = dt / m; i < m; i++) { this.offenV += ((auf - this.offen) * 2600 - this.offenV * 48) * h; this.offen += this.offenV * h; }
    for (const a of this.arme) a.rotation.z = -1.02 * (1 - this.offen);
  }
}

// ---------- Greifhaken: Schaft, Öse, drei klappbare Arme mit Widerhaken. Spitze zeigt nach +Y, der Ursprung liegt am Ziel ----------
let teile = null;
function greifhaken() {
  if (!teile) {
    const B = (t, a, b, c, d) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
    // Arm: verjüngter, flacher Bogen nach außen und zurück, dazu ein Widerhaken an der Spitze
    const p = [], idx = [], ring = (x, y, wx, wy, r, flach) => { for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2, c = Math.cos(a) * r, z = Math.sin(a) * r * flach; p.push(x + wx * c, y + wy * c, z); } };
    const M = 9; for (let i = 0; i <= M; i++) { const t = i / M, f = u => [B(u, 0.01, 0.115, 0.215, 0.205), B(u, 0, 0.085, 0.03, -0.15)], [x, y] = f(t), [x1, y1] = f(Math.min(1, t + 0.02)), [x0, y0] = f(Math.max(0, t - 0.02)), l = Math.hypot(x1 - x0, y1 - y0); ring(x, y, -(y1 - y0) / l, (x1 - x0) / l, 0.024 * (1 - 0.35 * t) * (i === M ? 0.08 : 1), 0.72 + 0.5 * t); }
    for (let i = 0; i < M; i++) for (let j = 0; j < 6; j++) { const a = i * 6 + j, b = i * 6 + (j + 1) % 6; idx.push(a, b, a + 6, b, b + 6, a + 6); }
    const w = p.length / 3; ring(0.207, -0.085, 1, 0, 0.012, 0.8); p.push(0.158, -0.055, 0); for (let j = 0; j < 6; j++) idx.push(w + j, w + 6, w + (j + 1) % 6);
    const arm = new T.BufferGeometry(); arm.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); arm.setIndex(idx); arm.computeVertexNormals();
    const schaft = new T.CylinderGeometry(0.030, 0.020, 0.30, 7); schaft.translate(0, -0.15, 0);
    const krone = new T.CylinderGeometry(0.012, 0.046, 0.075, 7); krone.translate(0, 0.025, 0); const bund = new T.CylinderGeometry(0.034, 0.034, 0.030, 7); bund.translate(0, -0.21, 0);
    const oese = new T.TorusGeometry(0.034, 0.011, 5, 10); oese.translate(0, -0.325, 0);
    teile = { arm, fest: [schaft, krone, bund, oese], eisen: toon('eisen', { figur: true }), hell: glut(PALETTE.orange[0], 1.5), kern: new T.CylinderGeometry(0.036, 0.036, 0.016, 7) };
  }
  const g = new T.Group(); for (const f of teile.fest) g.add(new T.Mesh(f, teile.eisen));
  const kern = new T.Mesh(teile.kern, teile.hell); kern.position.y = -0.028; g.add(kern);
  g.userData.arme = [0, 1, 2].map(i => { const d = new T.Group(), a = new T.Group(); d.rotation.y = i / 3 * Math.PI * 2; a.position.x = 0.022; a.add(new T.Mesh(teile.arm, teile.eisen)); d.add(a); g.add(d); return a; });
  return g;
}
