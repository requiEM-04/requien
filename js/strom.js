// Windstrom (Sturmklamm): eine Bahn aus Wind entlang einer Kurve. Wer hineinläuft, wird auf Tempo gerissen (schneller als alles,
// was die Beine schaffen) und um jede Kurve getragen; mit der Eingabe weicht man seitlich aus, springt und rutscht wie sonst auch.
// Stücke mit luft = 1 tragen frei durch die Luft (durch das Auge des Windrads). Kein eigener Knopf, gleich gut mit Daumen und Tasten.
// Die Bewegung steckt in steuerung.js (stromSchritt), hier Form, Abfrage und Bild in Weiß und Eisblau (Stil-Blatt: Wind).
import * as T from 'drei';
import { FARBEN } from './farben.js?v=v0.15';
import { WELT } from './stoffe.js?v=v0.15';

const { Fn, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, color, cross, exp, float, fract, length, max, mix, normalize, positionGeometry, sin, smoothstep, step, varying, vec3, vec4 } = T.TSL;

export class Strom {
  // punkte: Mittellinie in gleichen Abständen (Vector3); breite = halbe Breite (m); hoehe = so hoch über dem Boden trägt er noch;
  // tempo und luft: Funktionen von u (0 … 1 entlang der Bahn)
  constructor(punkte, { breite = 5, hoehe = 6.5, tempo = () => 36, luft = () => 0 } = {}) {
    const n = punkte.length; this.p = punkte; this.breite = breite; this.hoehe = hoehe; this.len = 0;
    this.s = [0]; for (let i = 1; i < n; i++) this.s.push(this.len += punkte[i].distanceTo(punkte[i - 1]));
    this.tempo = this.s.map(s => tempo(s / this.len)); this.luft = this.s.map(s => luft(s / this.len));
    this.kiste = new T.Box3().setFromPoints(punkte).expandByVector(new T.Vector3(breite + 3, hoehe + 2, breite + 3));
  }
  // Lage des Fußpunkts zur Bahn oder null, wenn er nicht im Strom ist. Richtung t ist waagrecht normiert, ty = Steigung je Meter,
  // d = Abstand nach rechts, y = Höhe der Mittellinie, vor = so viele Meter voraus gilt die Richtung (gegen das Hinaustragen in Kurven)
  bei(f, vor = 0, ziel = {}) {
    if (!this.kiste.containsPoint(f)) return null;
    let b = -1, bw = Infinity;
    for (let i = 0; i < this.p.length - 1; i++) {
      const p = this.p[i], dx = f.x - p.x, dz = f.z - p.z, dy = f.y - p.y, w = dx * dx + dz * dz + dy * dy * 0.25; if (w < bw) { bw = w; b = i; }
    }
    if (b > 0) { const a = this.p[b - 1], p = this.p[b]; if ((f.x - p.x) * (p.x - a.x) + (f.z - p.z) * (p.z - a.z) < 0) b--; }
    const A = this.p[b], B = this.p[b + 1], ex = B.x - A.x, ez = B.z - A.z, ll = ex * ex + ez * ez, roh = ((f.x - A.x) * ex + (f.z - A.z) * ez) / ll;
    if ((b === 0 && roh < 0) || (b === this.p.length - 2 && roh > 1)) return null;
    const u = Math.max(0, Math.min(1, roh)), y = A.y + (B.y - A.y) * u, luft = this.luft[b], l0 = Math.sqrt(ll);
    const d = ((f.x - A.x) * -ez + (f.z - A.z) * ex) / l0, dy = f.y - y;
    if (luft > 0 ? Math.hypot(d, dy) > this.breite + 2.5 : Math.abs(d) > this.breite || dy < -1 || dy > this.hoehe) return null;
    // Richtung ein Stück voraus
    let k = b, rest = vor + u * l0; while (k < this.p.length - 2) { const l = this.s[k + 1] - this.s[k]; if (rest <= l) break; rest -= l; k++; }
    const C = this.p[k], D = this.p[k + 1], tx = D.x - C.x, tz = D.z - C.z, l = Math.hypot(tx, tz);
    ziel.x = tx / l; ziel.z = tz / l; ziel.ty = (D.y - C.y) / l; ziel.d = d; ziel.y = y; ziel.luft = luft; ziel.tempo = this.tempo[b]; ziel.s = this.s[b] + u * l0; ziel.strom = this;
    return ziel;
  }
}
export function stromBei(stroeme, f, vor, ziel) { for (const s of stroeme) { const q = s.bei(f, vor, ziel); if (q) return q; } return null; }

// Bild: lange Striche, die der Bahn folgen (je Strich ein kurzer Bogen durch drei Punkte), ein Zeichenaufruf für alle Ströme
export function stroemeBauen(gruppe, stroeme) {
  if (!stroeme.length) return null;
  let z = 7; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647, a = [], b = [], c = [];
  for (const S of stroeme) {
    const L = 34, quer = new T.Vector3(), t = new T.Vector3();
    const ort = (s, o, h) => {
      s = Math.max(0, Math.min(S.len - 0.01, s)); let i = S.s.findIndex(x => x > s) - 1; if (i < 0) i = S.p.length - 2;
      const p = S.p[i].clone().lerp(S.p[i + 1], (s - S.s[i]) / (S.s[i + 1] - S.s[i])); t.subVectors(S.p[i + 1], S.p[i]); quer.set(-t.z, 0, t.x).normalize();
      return p.addScaledVector(quer, o).add(new T.Vector3(0, h, 0));
    };
    for (let k = 0, n = Math.round(S.len / 1.9); k < n; k++) {
      const s = (k + rnd() * 0.8) / n * (S.len - L * 0.5) - L * 0.25, luft = S.luft[Math.max(0, S.s.findIndex(x => x > s + L / 2) - 1)] > 0; let o, h;
      if (luft) { const w = rnd() * 6.283, r = 1.7 + rnd() * (S.breite - 1.9); o = Math.cos(w) * r; h = Math.sin(w) * r + 0.9; }
      else { o = (rnd() * 2 - 1) * (S.breite - 0.7); h = 0.25 + Math.pow(rnd(), 1.6) * 5 + (Math.abs(o) < 1.4 ? 2.4 : 0); }   // die Mitte vor der Figur bleibt frei
      const p0 = ort(s, o, h), pm = ort(s + L / 2, o, h), p2 = ort(s + L, o, h), p1 = pm.multiplyScalar(2).addScaledVector(p0, -0.5).addScaledVector(p2, -0.5);
      a.push(p0.x, p0.y, p0.z, rnd()); b.push(p1.x, p1.y, p1.z, 0.12 + rnd() * 0.14); c.push(p2.x, p2.y, p2.z, 0.85 + rnd() * 0.4);
    }
  }
  const e = new T.PlaneGeometry(2, 1, 1, 8), g = new T.InstancedBufferGeometry(); e.translate(0, 0.5, 0); g.index = e.index; g.setAttribute('position', e.attributes.position); g.instanceCount = a.length / 4;
  for (const [k, v] of [['sa', a], ['sb', b], ['sc', c]]) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(v), 4));
  const A = attribute('sa', 'vec4'), B = attribute('sb', 'vec4'), D = attribute('sc', 'vec4'), v = positionGeometry.y;
  const alter = fract(WELT.zeit.mul(1.05).mul(D.w).add(A.w)), t = alter.mul(float(1).sub(B.w)).add(v.mul(B.w)), r = float(1).sub(t);
  const p = A.xyz.mul(r.mul(r)).add(B.xyz.mul(r.mul(t).mul(2))).add(D.xyz.mul(t.mul(t))), richtung = B.xyz.sub(A.xyz).mul(r).add(D.xyz.sub(B.xyz).mul(t));
  const zu = cameraPosition.sub(p), l = length(zu), quer = normalize(cross(richtung, zu).add(vec3(0.0001, 0, 0))), breit = max(float(0.022), l.mul(0.001)).mul(sin(v.mul(3.1416)).add(0.04));
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.transparent = true; m.depthWrite = false; m.side = T.DoubleSide;
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p.add(quer.mul(positionGeometry.x).mul(breit)), 1)));
  const an = varying(smoothstep(0, 0.12, alter).mul(smoothstep(1, 0.8, alter)).mul(exp(l.div(-170))).mul(smoothstep(1.4, 4, l))), h = varying(v);
  m.colorNode = Fn(() => vec4(mix(color(FARBEN.wind.rand), color(FARBEN.wind.kern), step(0.5, h)), an.mul(0.66)))();
  const netz = new T.Mesh(g, m); netz.frustumCulled = false; netz.renderOrder = 3; gruppe.add(netz);
  return netz;
}
