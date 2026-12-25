// Aufwind und Sprungtuch: zwei Dinge, die allein durch Hineinlaufen tragen (kein Knopf, darum gleich gut mit Daumen und Tastatur).
// - Aufwind: Luftsäule über einem Schacht. Hebt bis zu ihrer Oberkante und lässt dort schweben; wer mit Tempo hindurchläuft,
//   wird hochgeworfen und behält den Schwung. Bild in Weiß und Eisblau (Stil-Blatt: Wind).
// - Sprungtuch: gespanntes Segeltuch mit orangem Saum. Jede Landung federt hoch, mit gehaltenem Sprung höher.
// Die Bewegung steckt in steuerung.js (windSchritt, tuchFedern), hier Form, Abfrage und Bild.
import * as T from 'drei';
import { FARBEN, PALETTE } from './farben.js?v=v0.17';
import { WELT, dunst, toon, glut } from './stoffe.js?v=v0.17';
import { festerQuader } from './physik.js?v=v0.17';

const { Fn, abs, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, color, cos, exp, float, fract, length, mix, normalize, positionGeometry, positionWorld, sin, smoothstep, step, uniform, varying, vec3, vec4 } = T.TSL;

// in welcher Säule steht der Fußpunkt? { x, z, r, y0, y1 } oder null
export function windBei(winde, f) {
  for (const w of winde) { const dx = f.x - w.x, dz = f.z - w.z; if (dx * dx + dz * dz < w.r * w.r && f.y > w.y0 - 0.5 && f.y < w.y1 + 0.6) return w; }
  return null;
}

// Bild aller Aufwinde: schmale Striche, die in Schrauben hinaufziehen, ein Zeichenaufruf
export function windeBauen(gruppe, winde) {
  if (!winde.length) return null;
  const werte = [], mass = []; let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const w of winde) { const n = Math.round(10 + (w.y1 - w.y0) * 0.9); for (let i = 0; i < n; i++) { werte.push(w.x, w.y0, w.z, rnd()); mass.push(w.y1 - w.y0, w.r * (0.35 + rnd() * 0.62), rnd(), 0.7 + rnd() * 0.8); } }
  const e = new T.PlaneGeometry(2, 1, 1, 6), g = new T.InstancedBufferGeometry(); e.translate(0, 0.5, 0);
  g.index = e.index; g.setAttribute('position', e.attributes.position); g.instanceCount = werte.length / 4;
  g.setAttribute('ort', new T.InstancedBufferAttribute(new Float32Array(werte), 4)); g.setAttribute('mass', new T.InstancedBufferAttribute(new Float32Array(mass), 4));
  const o = attribute('ort', 'vec4'), m = attribute('mass', 'vec4'), v = positionGeometry.y;
  const alter = fract(WELT.zeit.mul(float(13).div(m.x)).mul(m.w).add(o.w)), y = alter.mul(m.x).add(v.mul(m.w).mul(2.6));
  const w = m.z.mul(6.283).add(y.mul(0.06)), p = vec3(o.x.add(cos(w).mul(m.y)), o.y.add(y), o.z.add(sin(w).mul(m.y)));
  const zu = cameraPosition.sub(p), l = length(zu), quer = normalize(vec3(zu.z, 0, zu.x.negate()));
  const breit = float(0.03).max(l.mul(0.0011)).mul(sin(v.mul(3.1416)).add(0.05));
  const stoff = new T.NodeMaterial(); stoff.lights = false; stoff.fog = false; stoff.transparent = true; stoff.depthWrite = false; stoff.side = T.DoubleSide;
  stoff.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p.add(quer.mul(positionGeometry.x).mul(breit)), 1)));
  const an = varying(smoothstep(0, 0.1, alter).mul(smoothstep(1, 0.72, alter)).mul(exp(l.div(-190))).mul(smoothstep(1.5, 5, l))), h = varying(v);
  stoff.colorNode = Fn(() => vec4(mix(color(FARBEN.wind.rand), color(FARBEN.wind.kern), step(0.55, h)), an.mul(0.62)))();
  const netz = new T.Mesh(g, stoff); netz.frustumCulled = false; netz.renderOrder = 3; gruppe.add(netz);
  return netz;
}

// ---------- Sprungtuch ----------
const stoss = uniform(new T.Vector4(0, 0, 0, -99));   // x, y, z des letzten Aufpralls, Zeitpunkt
let tuchStoff = null;
function stoffTuch() {
  if (tuchStoff) return tuchStoff;
  const m = tuchStoff = toon('hell', { ton: true, muster: null, beidseitig: true, leucht: 0.34 });
  const p = positionGeometry, t = WELT.zeit.sub(stoss.w), d = length(p.sub(stoss.xyz));
  // Mulde am Aufprall, schwingt aus; der Rand (Attribut „frei“ = 0) ist festgezurrt
  const mulde = exp(d.mul(d).mul(-0.16)).mul(cos(t.mul(15))).mul(exp(t.mul(-4.2))).mul(step(0, t)).mul(1.1);
  const hub = attribute('frei', 'float').mul(sin(WELT.zeit.mul(1.4).add(p.x.mul(0.5)).add(p.z.mul(0.4))).mul(0.05).sub(0.16).sub(mulde));
  m.positionNode = p.add(vec3(0, hub, 0));
  return m;
}
export class Sprungtuch {
  // Mitte x/z, Breite b, Tiefe t, Höhe y, Federhöhe hoch (m)
  constructor({ gruppe, welt, H, x, z, b, t, y, hoch = 9 }) {
    Object.assign(this, { x, z, b, t, y, hoch });
    festerQuader(welt, { x, y: y - 0.15, z }, { x: b / 2, y: 0.15, z: t / 2 });
    const B = H.bau, M = H.M, V = (a, c, d) => new T.Vector3(a, c, d), saum = glut(PALETTE.orange[1], 1.15);
    // Rahmen auf vier Streben, oranger Saum
    for (const s of [-1, 1]) {
      B.balken(M.eisen, V(x - b / 2 - 0.2, y - 0.1, z + s * (t / 2 + 0.16)), V(x + b / 2 + 0.2, y - 0.1, z + s * (t / 2 + 0.16)), 0.16); B.balken(M.eisen, V(x + s * (b / 2 + 0.16), y - 0.1, z - t / 2 - 0.2), V(x + s * (b / 2 + 0.16), y - 0.1, z + t / 2 + 0.2), 0.16);
      B.kiste(saum, x, z + s * (t / 2 - 0.02), b, 0.16, y - 0.05, y + 0.02, { fase: 0, ohne: '' }); B.kiste(saum, x + s * (b / 2 - 0.02), z, 0.16, t, y - 0.05, y + 0.02, { fase: 0, ohne: '' });
    }
    const N = 10, pos = [], nor = [], ton = [], frei = [], P = (i, k) => [x + (i / N - 0.5) * b, y - 0.01, z + (k / N - 0.5) * t], F = (i, k) => (1 - (i / N * 2 - 1) ** 4) * (1 - (k / N * 2 - 1) ** 4);
    for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) for (const [a, c] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { pos.push(...P(i + a, k + c)); nor.push(0, 1, 0); const h = Math.floor(i / 2) % 2 ? 0.5 : 0.4; ton.push(h, h, h, 0); frei.push(F(i + a, k + c)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('ton', new T.Float32BufferAttribute(ton, 4)); g.setAttribute('frei', new T.Float32BufferAttribute(frei, 1));
    const netz = new T.Mesh(g, stoffTuch()); netz.receiveShadow = true; gruppe.add(netz);
  }
  traegt(f) { return Math.abs(f.x - this.x) < this.b / 2 + 0.2 && Math.abs(f.z - this.z) < this.t / 2 + 0.2 && Math.abs(f.y - this.y) < 0.5; }
}
export function tuchStoss(f) { stoss.value.set(f.x, f.y, f.z, WELT.zeit.value); }
