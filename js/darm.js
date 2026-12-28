// Was aus einem zerrissenen Menschen hängt: ein Klumpen Fleisch auf der offenen Stelle, daran baumelt das Gedärm (Kette aus zwölf Gliedern,
// Verlet). Ein Zeichenaufruf, sichtbar nur, solange einer zerrissen ist (fressen.js).
import * as T from 'drei';

const zuf = (a, b) => a + Math.random() * (b - a), _n = new T.Vector3(), _v = new T.Vector3(), OBEN = new T.Vector3(0, 1, 0), GLIEDER = 12;

export class Darm {
  constructor(szene, stoff) {
    const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + 0.2 * Math.sin(x * 4.1 + y * 2.3) + 0.16 * Math.sin(z * 5.3 - x * 3.7); p.setXYZ(i, x * f, y * f, z * f); } g.computeVertexNormals();
    this.netz = new T.InstancedMesh(g, stoff, GLIEDER + 1); this.netz.instanceMatrix.setUsage(T.DynamicDrawUsage); this.netz.frustumCulled = false; this.netz.receiveShadow = true; szene.add(this.netz); this.d = new T.Object3D();
    this.p = Array.from({ length: GLIEDER + 1 }, () => new T.Vector3(0, -60, 0)); this.alt = this.p.map(q => q.clone()); this.l = 0.13; this.bild(0, new T.Vector3(0, -60, 0));   // bis zum ersten Bild sichtbar, damit der Stoff übersetzt ist
  }
  legen(p) { this.p.forEach((q, i) => { q.set(p.x + zuf(-0.12, 0.12), p.y - i * this.l * 0.5, p.z + zuf(-0.12, 0.12)); this.alt[i].copy(q); }); }
  // p = offene Stelle, gross = Maß der Figur
  bild(dt, p, gross = 1) {
    const P = this.p, A = this.alt, D = this.d, l = this.l * gross, schritt = Math.min(dt, 0.033); this.netz.visible = true;
    for (let i = 1; i <= GLIEDER; i++) { const q = P[i], o = A[i]; _v.subVectors(q, o).multiplyScalar(0.965); o.copy(q); q.add(_v); q.y = Math.max(0.09, q.y - 15 * schritt * schritt); }
    for (let k = 0; k < 7; k++) { P[0].copy(p); for (let i = 1; i <= GLIEDER; i++) { _n.subVectors(P[i], P[i - 1]); const w = _n.length() || 1e-4, r = (w - l) / w; if (i === 1) P[i].addScaledVector(_n, -r); else { P[i - 1].addScaledVector(_n, r * 0.5); P[i].addScaledVector(_n, -r * 0.5); } } } P[0].copy(p);
    for (let i = 0; i < GLIEDER; i++) { const w = 0.066 * gross * (1 + 0.35 * Math.sin(i * 2.4)); _n.subVectors(P[i + 1], P[i]); const s = _n.length(); D.position.addVectors(P[i], P[i + 1]).multiplyScalar(0.5); D.quaternion.setFromUnitVectors(OBEN, _n.divideScalar(s || 1)); D.scale.set(w, Math.max(w, s * 0.72), w); D.updateMatrix(); this.netz.setMatrixAt(i, D.matrix); }
    D.position.copy(p); D.quaternion.identity(); D.scale.set(0.2 * gross, 0.15 * gross, 0.18 * gross); D.updateMatrix(); this.netz.setMatrixAt(GLIEDER, D.matrix); this.netz.instanceMatrix.needsUpdate = true;
  }
  weg() { this.netz.visible = false; }
}
