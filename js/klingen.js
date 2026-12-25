// Zwei Sichelklingen an den Unterarmen, dazu die Armhaltung, die es als Clip nicht gibt: Arme greifen zu ihren Seilen, der Hieb
// zieht beide Klingen gekreuzt durch. Die Haltung kommt nach den Clips obendrauf (figur.js) und klingt weich aus.
import * as T from 'drei';
import { glut, toon } from './stoffe.js?v=v0.16';

const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = u => u * u * (3 - 2 * u);
const SPUR = 12, DAUER = 0.36;
const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _d = new T.Vector3(), _q = new T.Quaternion();
// Richtungen im Rahmen der Figur (x nach links, z nach vorn) für die linke Seite: ausgeholt, durchgezogen, ausgeschwungen; Oberarm, Unterarm
const POSEN = { hoch: [[0.72, 0.62, -0.3], [0.42, 0.82, 0.15]], durch: [[-0.12, -0.12, 0.98], [-0.85, -0.2, 0.5]], aus: [[-0.25, -0.62, 0.72], [-0.9, -0.42, -0.1]], flug: [[0.62, -0.12, -0.72], [0.5, 0.12, -0.85]], griff: [[0.45, -0.3, 0.8], [-0.3, 0.55, 0.75]] };

export class Klingen {
  constructor(szene, held) {
    this.held = held; this.t = 9; this.wFlug = 0; this.arme = [];
    const stahl = glut('#DCEBFF', 0.92), ruecken = toon('eisen', { figur: true, leucht: 0.7 });
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
      const ober = held.k('UpperArm' + n), unter = held.k('LowerArm' + n), hand = held.k('Wrist' + n), e = hand.position.clone(), l = e.length(), d = e.clone().normalize();
      // Sichel: setzt am Ellbogen an, läuft außen am Arm entlang und biegt sich vor der Hand zur Spitze
      const g = new T.Group(), form = (b, o, dick) => { const f = new T.Shape(), N = 14, P = u => [-0.35 + u * 2.55, 0.17 + Math.sin(u * 2.6) * 0.33 - u * u * 0.34]; for (let i = 0; i <= N; i++) { const [x, y] = P(i / N); i ? f.lineTo(x, y + b * Math.sin(Math.min(1, (1 - i / N) * 1.5 + 0.02) * 1.57)) : f.moveTo(x, y); } for (let i = N; i >= 0; i--) { const [x, y] = P(i / N); f.lineTo(x, y + o); } const x = new T.ExtrudeGeometry(f, { depth: dick, bevelEnabled: false }); x.translate(0, 0, -dick / 2); return x; };
      const k = new T.Mesh(form(0.3, 0, 0.012), stahl), r = new T.Mesh(form(0.07, -0.05, 0.05), ruecken); g.add(k, r); g.scale.setScalar(l);
      // x entlang des Unterarms, y nach außen
      const welt = new T.Vector3(s, 0.25, -0.35).normalize(), innen = welt.applyQuaternion(unter.getWorldQuaternion(new T.Quaternion()).invert()); innen.addScaledVector(d, -innen.dot(d)).normalize();
      g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(d, innen, new T.Vector3().crossVectors(d, innen))); unter.add(g);
      const spitze = new T.Object3D(), wurzel = new T.Object3D(); spitze.position.set(2.2, 0.1, 0); wurzel.position.set(0.9, 0.3, 0); g.add(spitze, wurzel);
      const geo = new T.BufferGeometry(), idx = []; geo.setAttribute('position', new T.BufferAttribute(new Float32Array(SPUR * 6), 3).setUsage(T.DynamicDrawUsage)); const uv = new Float32Array(SPUR * 4); for (let i = 0; i < SPUR; i++) uv.set([i / (SPUR - 1), 0, i / (SPUR - 1), 1], i * 4); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); for (let i = 0; i < SPUR - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); geo.setIndex(idx);
      const m = new T.NodeMaterial(); Object.assign(m, { lights: false, fog: false, transparent: true, depthWrite: false, side: T.DoubleSide }); const { uv: U, color, vec4, step, float, uniform, mix } = T.TSL, kraft = uniform(0), q = U(); m.colorNode = vec4(mix(color('#9FDDFF'), color('#FFFFFF'), step(0.62, q.y)).mul(1.25), step(q.x, float(0.35).add(q.y.mul(0.65))).mul(kraft).mul(float(1).sub(q.x.mul(0.6))));
      const spur = new T.Mesh(geo, m); spur.frustumCulled = false; spur.renderOrder = 4; szene.add(spur);
      this.arme.push({ s, ober, unter, hand, spitze, wurzel, spur, kraft, wSeil: 0, alt: [] });
    }
  }
  // treffer = true: Schlag beginnt gleich im Durchziehen
  schlag(treffer = false) { this.t = treffer ? 0.09 : 0; this.wechsel = !this.wechsel; }
  richte(knochen, kind, ziel, w) { if (w < 0.01) return; _a.setFromMatrixPosition(knochen.matrixWorld); _b.setFromMatrixPosition(kind.matrixWorld).sub(_a).normalize(); _c.copy(ziel).lerp(_b, 1 - w); if (_c.lengthSq() < 1e-4) return; this.held.dreheZu(knochen, _b, _c.normalize()); knochen.updateMatrixWorld(true); }
  // nach held.bild(): Arme überschreiben, Klingenspur nachführen
  bild(dt, { seile, flug, griff }) {
    const H = this.held; this.t += dt; H.huelle.updateMatrixWorld(true); this.wFlug += ((flug || griff ? 1 : 0) - this.wFlug) * Math.min(1, dt * 14); if (flug) this.t = Math.min(this.t, 0.075);
    const u = this.t / DAUER, wS = u < 1 ? 1 : klemm(1 - (this.t - DAUER) / 0.18), q = H.huelle.getWorldQuaternion(_q).clone(), tmp = this._t ||= [new T.Vector3(), new T.Vector3()];
    for (const a of this.arme) {
      const seil = seile?.[a.s > 0 ? 0 : 1], dran = !!seil?.dran; a.wSeil += ((dran ? 1 : 0) - a.wSeil) * Math.min(1, dt * 16);
      const P = (p, j, z) => z.set(p[j][0] * a.s, p[j][1], p[j][2]);
      if (a.wSeil > 0.01 && seil.seil) { _d.setFromMatrixPosition(a.ober.matrixWorld); const r = tmp[0].copy(seil.seil.a).sub(_d).normalize(); this.richte(a.ober, a.unter, tmp[1].copy(r).applyAxisAngle(H.huelle.up, a.s * 0.18), a.wSeil * 0.92); this.richte(a.unter, a.hand, r, a.wSeil); }
      if (this.wFlug > 0.01 || wS > 0) for (const [j, k, n] of [[0, a.ober, a.unter], [1, a.unter, a.hand]]) {
        const z = tmp[0]; if (u < 1 || wS > 0) { const v = klemm((this.t - (a.s > 0) * 0.025) / DAUER); if (v < 0.24) P(POSEN.hoch, j, z); else if (v < 0.52) P(POSEN.hoch, j, z).lerp(P(POSEN.durch, j, tmp[1]), weich((v - 0.24) / 0.28)); else P(POSEN.durch, j, z).lerp(P(POSEN.aus, j, tmp[1]), weich(klemm((v - 0.52) / 0.4))); if (this.wFlug > 0.01) z.lerp(P(griff ? POSEN.griff : POSEN.flug, j, tmp[1]), this.wFlug * (griff && u < 1 ? 0.2 : 1)); } else P(griff ? POSEN.griff : POSEN.flug, j, z);
        this.richte(k, n, z.normalize().applyQuaternion(q), Math.max(wS, this.wFlug));
      }
      const x = [a.spitze.getWorldPosition(new T.Vector3()), a.wurzel.getWorldPosition(new T.Vector3())]; if (dt > 0) { a.alt.unshift(x); if (a.alt.length > SPUR) a.alt.length = SPUR; }
      const an = u > 0.12 && u < 1.05 ? 1 : 0; a.kraft.value += (an * 0.85 - a.kraft.value) * Math.min(1, dt * (an ? 40 : 14)); a.spur.visible = a.kraft.value > 0.02 && a.alt.length > 2 || !this.warm;
      if (a.spur.visible) { const p = a.spur.geometry.attributes.position; for (let i = 0; i < SPUR; i++) { const y = a.alt[Math.min(i, a.alt.length - 1)]; p.array.set([y[1].x, y[1].y, y[1].z, y[0].x, y[0].y, y[0].z], i * 6); } p.needsUpdate = true; }
    }
    if (dt > 0) this.warm = true;
  }
}
