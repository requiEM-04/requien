// Die Ausrüstung in Bewegung: zwei Handsicheln, der Greifhaken im Werfer, das Seilrad auf dem Rücken, dazu die Armhaltung, die es als
// Clip nicht gibt: Arme zeigen an ihren Seilen entlang, der Hieb zieht beide Klingen gekreuzt durch. Die Haltung kommt nach den Clips
// obendrauf (figur.js) und klingt weich aus.
// - Sicheln liegen im Rückhandgriff am Unterarm an. Beim Ausholen wirbeln sie nach vorn und schneiden mit der hohlen Seite.
// - Das Rad dreht sich mit der Seillänge: Werfen spult ab, Ziehen und Lösen spulen auf. Das Seil glüht nur, solange es arbeitet.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=r0.6';

const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = u => u * u * (3 - 2 * u);
const SPUR = 12, DAUER = 0.36;
const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _d = new T.Vector3(), _q = new T.Quaternion(), _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1);
// Richtungen im Rahmen der Figur (x nach links, z nach vorn) für die linke Seite: ausgeholt, durchgezogen, ausgeschwungen; Oberarm, Unterarm
const POSEN = { hoch: [[0.72, 0.62, -0.3], [0.42, 0.82, 0.15]], durch: [[-0.12, -0.12, 0.98], [-0.85, -0.2, 0.5]], aus: [[-0.25, -0.62, 0.72], [-0.9, -0.42, -0.1]], flug: [[0.62, -0.12, -0.72], [0.5, 0.12, -0.85]], griff: [[0.45, -0.3, 0.8], [-0.3, 0.55, 0.75]], frei: [[0.62, -0.52, -0.42], [0.62, -0.18, -0.62]] };
// Rumpf beim Hieb: Brust öffnen, durchziehen, ausschwingen (Bogenmaß, + = nach vorn)
const RUMPF = [-0.30, 0.42, 0.30];
// Handrahmen der linken Hand in Modellachsen: x außen, y zum Ellbogen, z Daumen. Spitze und Wurzel der Klinge ab Griffmitte (Modellmeter)
const HAND = new T.Matrix4().makeBasis(new T.Vector3(0.74314, 0.66913, 0), new T.Vector3(-0.64925, 0.72107, -0.24192), new T.Vector3(-0.16188, 0.17978, 0.9703));
const SPITZE = [-0.1623, 0.241, -0.1895], WURZEL = [0.0634, 0.0706, -0.186], NEIGE = -0.64;

export class Klingen {
  constructor(szene, held) {
    this.held = held; this.t = 9; this.wFlug = 0; this.vor = 0; this.arme = []; this.laenge = 0; this.radW = 0; this.radV = 0;
    this.rad = held.k('Rad'); this.rumpf = ['Spine2', 'Chest'].map(n => held.k(n)); this.handQ = new T.Quaternion().setFromRotationMatrix(HAND); this.handI = this.handQ.clone().invert();
    for (const [s, n] of [[1, 'L'], [-1, 'R']]) {
      const ober = held.k('UpperArm' + n), unter = held.k('LowerArm' + n), hand = held.k('Wrist' + n), sichel = held.k('Sichel' + n), greifer = held.k('Greifer' + n);
      const spitze = new T.Object3D(), wurzel = new T.Object3D(); spitze.position.set(SPITZE[0] * s, SPITZE[1], SPITZE[2]); wurzel.position.set(WURZEL[0] * s, WURZEL[1], WURZEL[2]); sichel.add(spitze, wurzel);
      const geo = new T.BufferGeometry(), idx = []; geo.setAttribute('position', new T.BufferAttribute(new Float32Array(SPUR * 6), 3).setUsage(T.DynamicDrawUsage)); const uv = new Float32Array(SPUR * 4); for (let i = 0; i < SPUR; i++) uv.set([i / (SPUR - 1), 0, i / (SPUR - 1), 1], i * 4); geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
      for (let i = 0; i < SPUR - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } geo.setIndex(idx);
      const m = new T.NodeMaterial(); Object.assign(m, { lights: false, fog: false, transparent: true, depthWrite: false, side: T.DoubleSide }); const { uv: U, color, vec4, uniform, mix } = T.TSL, kraft = uniform(0), rot = this.rot ||= uniform(0), q = U();
      // Spur: heller Saum an der Spitze, nach innen und nach hinten weich auslaufend; nach einem Treffer zieht sie Blut mit
      m.colorNode = vec4(mix(mix(color('#C9B899'), color('#FFF6E4'), q.y.mul(q.y)), mix(color(PALETTE.blut[1]), color(PALETTE.blut[0]), q.y), rot), q.x.oneMinus().pow(1.6).mul(q.y.pow(1.5)).mul(kraft));
      const spur = new T.Mesh(geo, m); spur.frustumCulled = false; spur.renderOrder = 4; szene.add(spur);
      this.arme.push({ s, ober, unter, hand, sichel, greifer, spitze, wurzel, spur, kraft, wSeil: 0, wFrei: 0, alt: [], haken: 1 });
    }
  }
  // treffer = true: Schlag beginnt gleich im Durchziehen
  schlag(treffer = false, blut = false) { this.t = treffer ? 0.09 : 0; if (blut) this.rot.value = 1; else if (!treffer) this.rot.value *= 0.5; this.wechsel = !this.wechsel; }
  richte(knochen, kind, ziel, w) { if (w < 0.01) return; _a.setFromMatrixPosition(knochen.matrixWorld); _b.setFromMatrixPosition(kind.matrixWorld).sub(_a).normalize(); _c.copy(ziel).lerp(_b, 1 - w); if (_c.lengthSq() < 1e-4) return; this.held.dreheZu(knochen, _b, _c.normalize()); knochen.updateMatrixWorld(true); }
  // Sichel um den Griff stellen: 0 = am Unterarm angelegt, 1 = nach vorn geschlagen (dreht sich durch die Faust)
  stellen(a, u) {
    const q = _q1.setFromAxisAngle(Z, NEIGE * u).multiply(_q2.setFromAxisAngle(X, Math.PI * u)); q.premultiply(this.handQ).multiply(this.handI);
    if (a.s < 0) { q.y = -q.y; q.z = -q.z; } a.sichel.quaternion.copy(q);
  }
  // Greifhaken im Werfer: weg, solange der echte unterwegs ist; Rad dreht mit der Seillänge
  geraet(dt, seile) {
    let laenge = 0, an = 0;
    for (const a of this.arme) {
      const seil = seile?.[a.s > 0 ? 0 : 1]?.seil, aus = seil && seil.zustand !== 'aus'; if (aus) { laenge += seil.laenge || 0; an = 1; }
      a.haken = aus ? 0 : Math.min(1, a.haken + dt / 0.09); a.greifer.scale.setScalar(Math.max(0.001, a.haken * (1 + 0.35 * Math.sin(a.haken * Math.PI))));
    }
    const v = dt > 0 ? klemm((laenge - this.laenge) / dt * 3.2, -34, 34) : 0; this.laenge = laenge;
    this.radV += (v - this.radV) * (1 - Math.exp(-dt * (Math.abs(v) > Math.abs(this.radV) ? 30 : 5))); this.radW = (this.radW + this.radV * dt) % (Math.PI * 2);
    if (this.rad) this.rad.quaternion.setFromAxisAngle(Z, this.radW);
    if (this.held.glut) { const g = Math.max(an * 0.6, klemm(Math.abs(this.radV) / 18)); this.held.glut.value += (Math.max(0.12, g) - this.held.glut.value) * (1 - Math.exp(-dt * (g > this.held.glut.value ? 26 : 3.5))); }
  }
  // nach held.bild(): Arme überschreiben, Klingenspur nachführen
  bild(dt, { seile, flug, griff }) {
    const H = this.held; this.t += dt; this.zeit = (this.zeit || 0) + dt; this.geraet(dt, seile);
    if (flug) this.t = Math.min(this.t, 0.075);
    const u = this.t / DAUER, wS = u < 1 ? 1 : klemm(1 - (this.t - DAUER) / 0.18), tmp = this._t ||= [new T.Vector3(), new T.Vector3()];
    // Rumpf holt mit aus und schlägt mit durch
    if (wS > 0) { const v = klemm(this.t / DAUER), x = v < 0.24 ? RUMPF[0] * weich(v / 0.24) : v < 0.52 ? RUMPF[0] + (RUMPF[1] - RUMPF[0]) * weich((v - 0.24) / 0.28) : RUMPF[1] + (RUMPF[2] - RUMPF[1]) * weich(klemm((v - 0.52) / 0.4)); for (const k of this.rumpf) k.quaternion.multiply(_q1.setFromAxisAngle(X, x * wS * 0.5)); }
    H.huelle.updateMatrixWorld(true); this.wFlug += ((flug || griff ? 1 : 0) - this.wFlug) * Math.min(1, dt * 14);
    const q = H.huelle.getWorldQuaternion(_q).clone(), vor = flug || griff || this.t < DAUER + 0.10 ? 1 : 0; this.vor += (vor - this.vor) * (1 - Math.exp(-dt * (vor ? 30 : 11)));
    for (const a of this.arme) {
      const seil = seile?.[a.s > 0 ? 0 : 1], dran = !!seil?.dran; a.wSeil += ((dran ? 1 : 0) - a.wSeil) * Math.min(1, dt * 16);
      const P = (p, j, z) => z.set(p[j][0] * a.s, p[j][1], p[j][2]);
      if (a.wSeil > 0.01 && seil.seil) { _d.setFromMatrixPosition(a.ober.matrixWorld); const r = tmp[0].copy(seil.seil.a).sub(_d).normalize(); this.richte(a.ober, a.unter, tmp[1].copy(r).applyAxisAngle(H.huelle.up, a.s * 0.18), a.wSeil * 0.92); this.richte(a.unter, a.hand, r, a.wSeil); }
      // nur ein Seil: der freie Arm schleppt mit der Sichel hinterher und pendelt nach, statt mit hochzugreifen
      const frei = !dran && !!seile?.some(x => x.dran); a.wFrei += ((frei ? 1 : 0) - a.wFrei) * Math.min(1, dt * (frei ? 9 : 7));
      if (a.wFrei > 0.01) for (const [j, k, n] of [[0, a.ober, a.unter], [1, a.unter, a.hand]]) { const z = P(POSEN.frei, j, tmp[0]); z.y += Math.sin(this.zeit * 2.3 + j) * 0.10; z.z += Math.sin(this.zeit * 1.7 + j * 0.8) * 0.08; this.richte(k, n, z.normalize().applyQuaternion(q), a.wFrei * 0.94); }
      if (this.wFlug > 0.01 || wS > 0) for (const [j, k, n] of [[0, a.ober, a.unter], [1, a.unter, a.hand]]) {
        const z = tmp[0]; if (u < 1 || wS > 0) { const v = klemm((this.t - (a.s > 0 === !this.wechsel) * 0.035) / DAUER); if (v < 0.24) P(POSEN.hoch, j, z); else if (v < 0.52) P(POSEN.hoch, j, z).lerp(P(POSEN.durch, j, tmp[1]), weich((v - 0.24) / 0.28)); else P(POSEN.durch, j, z).lerp(P(POSEN.aus, j, tmp[1]), weich(klemm((v - 0.52) / 0.4))); if (flug) z.lerp(P(POSEN.flug, j, tmp[1]), klemm(1 - this.t / 0.075) * 0.85); } else P(griff ? POSEN.griff : POSEN.flug, j, z);
        this.richte(k, n, z.normalize().applyQuaternion(q), Math.max(wS, this.wFlug));
      }
      this.stellen(a, this.vor); a.sichel.updateMatrixWorld(true);
      const x = [a.spitze.getWorldPosition(new T.Vector3()), a.wurzel.getWorldPosition(new T.Vector3())]; if (dt > 0) { a.alt.unshift(x); if (a.alt.length > SPUR) a.alt.length = SPUR; }
      const an = u > 0.12 && u < 1.05 ? 1 : 0; a.kraft.value += (an * (H.egoAn ? 0.22 : 0.8) - a.kraft.value) * Math.min(1, dt * (an ? 40 : 14)); a.spur.visible = a.kraft.value > 0.02 && a.alt.length > 2 || !this.warm;
      if (a.spur.visible) { const p = a.spur.geometry.attributes.position; for (let i = 0; i < SPUR; i++) { const y = a.alt[Math.min(i, a.alt.length - 1)]; p.array.set([y[1].x, y[1].y, y[1].z, y[0].x, y[0].y, y[0].z], i * 6); } p.needsUpdate = true; }
    }
    if (dt > 0) this.warm = true;
  }
}
