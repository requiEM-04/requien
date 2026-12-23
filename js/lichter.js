// Laternen, Lichthöfe und Lichterketten (v0.10). Jede Laterne meldet sich hier an; die nächsten acht zur Kamera leuchten die
// Stoffe an (WELT.lampen in stoffe.js), alle zeigen einen gezeichneten Lichthof (zwei harte Scheiben, weicher Auslauf).
import * as T from 'drei';
import { PALETTE } from './farben.js?v=v0.10';
import { WELT, LAMPEN_MAX, glut } from './stoffe.js?v=v0.10';

const { Fn, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, color, exp, float, length, max, mix, positionGeometry, sin, smoothstep, varying, vec3, vec4 } = T.TSL;

// Lichthöfe: Flächen, die sich im Vertex-Schritt zur Kamera drehen. orte = [{ p: Vector3, r, farbe, kraft, weit }]
export function hoefeBauen(gruppe, orte) {
  if (!orte.length) return null;
  const g = new T.InstancedBufferGeometry(), e = new T.PlaneGeometry(2, 2);
  g.index = e.index; g.setAttribute('position', e.attributes.position); g.instanceCount = orte.length;
  const ort = new Float32Array(orte.length * 4), art = new Float32Array(orte.length * 4), c = new T.Color();
  orte.forEach((o, i) => { c.set(o.farbe || PALETTE.lampe[0]); ort.set([o.p.x, o.p.y, o.p.z, o.r], i * 4); art.set([c.r, c.g, c.b, o.kraft ?? 1], i * 4); });
  g.setAttribute('ort', new T.InstancedBufferAttribute(ort, 4)); g.setAttribute('art', new T.InstancedBufferAttribute(art, 4));
  g.setAttribute('sicht', new T.InstancedBufferAttribute(new Float32Array(orte.map(o => o.weit || 1e6)), 1));
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.transparent = true; m.depthWrite = false; m.blending = T.AdditiveBlending;
  const o = attribute('ort', 'vec4'), a = varying(attribute('art', 'vec4')), q = varying(positionGeometry.xy);
  const mitte = vec3(o.xyz), zu = cameraPosition.sub(mitte), l = length(zu);
  // ein Stück zur Kamera rücken, damit der Hof nicht in der Wand steckt; weit weg nie kleiner als ein paar Bildpunkte
  const v = cameraViewMatrix.mul(vec4(mitte.add(zu.div(max(l, 0.01)).mul(o.w.mul(0.35))), 1));
  const sicht = attribute('sicht', 'float'), r = max(o.w, l.mul(0.0035)).mul(smoothstep(sicht, sicht.mul(0.7), l));
  m.vertexNode = cameraProjectionMatrix.mul(vec4(v.xy.add(positionGeometry.xy.mul(r)), v.z, 1));
  const fern = varying(exp(l.div(-420)).mul(o.w.div(max(r, 0.001))).mul(smoothstep(1.2, 9, l).mul(0.75).add(0.25)).mul(sin(WELT.zeit.mul(2.3).add(o.x.mul(3))).mul(0.04).add(0.96)));
  m.colorNode = Fn(() => {
    const e = length(q);
    const h = smoothstep(1, 0.1, e).pow(2.2).mul(0.55).add(smoothstep(0.46, 0.44, e).mul(0.10)).add(smoothstep(0.25, 0.235, e).mul(0.16));
    return vec4(a.rgb.mul(h).mul(a.a).mul(fern), 1);
  })();
  const netz = new T.Mesh(g, m); netz.frustumCulled = false; netz.renderOrder = 4;
  gruppe.add(netz);
  return netz;
}

export class Lichter {
  constructor() { this.liste = []; this.hoefe = []; this.birnen = []; this.takt = 0; }
  // Laterne an Punkt p (Vector3): r = Reichweite des Lichts auf Flächen, hof = Größe des Lichthofs
  laterne(p, r = 8, hof = 1.5, farbe = PALETTE.lampe[0]) { this.liste.push({ p: p.clone(), r }); this.hoefe.push({ p: p.clone(), r: hof, farbe, kraft: 0.9 }); }
  schein(p, r, farbe = PALETTE.lampe[0], kraft = 0.6, weit = 0) { this.hoefe.push({ p: p.clone(), r, farbe, kraft, weit }); }
  birne(p) { this.birnen.push(p.clone()); this.hoefe.push({ p: p.clone(), r: 0.42, farbe: PALETTE.lampe[0], kraft: 0.55 }); }
  bauen(gruppe) {
    hoefeBauen(gruppe, this.hoefe);
    if (this.birnen.length) {
      const im = new T.InstancedMesh(new T.OctahedronGeometry(0.09, 0), glut(PALETTE.lampe[0], 1.6), this.birnen.length), o = new T.Object3D();
      this.birnen.forEach((p, i) => { o.position.copy(p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.frustumCulled = false; gruppe.add(im);
    }
  }
  // je Bild: die nächsten Laternen auswählen (alle 6 Bilder), am Rand der Auswahl weich ausblenden
  bild(kamera, fuss) {
    if (this.takt++ % 6) return;
    const n = WELT.lampenZahl.value, a = WELT.lampen.array;
    for (const l of this.liste) l.d = l.p.distanceTo(fuss) * 0.6 + l.p.distanceTo(kamera.position) * 0.4 - l.r * 0.4;
    const s = [...this.liste].sort((x, y) => x.d - y.d);
    const grenze = s[n] ? s[n].d : Infinity;
    for (let i = 0; i < LAMPEN_MAX; i++) {
      const l = i < n ? s[i] : null;
      if (l) a[i].set(l.p.x, l.p.y, l.p.z, Math.max(0.01, l.r * Math.min(1, Math.max(0, (grenze - l.d) / 6)))); else a[i].set(0, -9999, 0, 0.01);
    }
  }
}
