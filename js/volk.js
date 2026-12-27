// Das Volk der Naht: viele Menschen als ein Netz je Feld (Instanzen), bewegt nur im Vertex-Schritt. Sie stehen, lehnen am Geländer, wiegen
// sich, reden mit den Händen; bei Angst (WELT.angst) weichen sie zur Wand zurück, ducken sich und zittern. Wer nah vor der Kamera steht
// (Leute auf der Waage, in den Käfigen), ist dagegen eine richtige Figur (kampf.js, leute). Nur Erwachsene.
import * as T from 'drei';
import { Stoff, WELT, zufall2 } from './stoffe.js?v=r0.5';

const { abs, attribute, cos, float, instanceIndex, mix, positionGeometry, positionLocal, sin, smoothstep, step, vec2, vec3 } = T.TSL;

// Ein Mensch aus wenigen Ringen: Kittel bis zum Boden, Schultern, Hals, Kopf, zwei Arme, Schürze oder Tuch. ton.a = 1: Kleid (stoffe.js, volk)
function mensch() {
  const pos = [], nor = [], ton = [], idx = [], ring = (profil, seg, x0 = 0, neig = 0) => { const ab = pos.length / 3;
    profil.forEach(([y, rx, rz, t, kleid, z = 0]) => { for (let i = 0; i <= seg; i++) { const w = i / seg * 6.2832, c = Math.cos(w), s = Math.sin(w), l = Math.hypot(c / Math.max(rx, 0.01), s / Math.max(rz, 0.01)); pos.push(x0 + c * rx + neig * (1.4 - y), y, s * rz + z); nor.push(c / Math.max(rx, 0.01) / l, 0.15, s / Math.max(rz, 0.01) / l); ton.push(t, t, t, kleid); } });
    for (let j = 0; j < profil.length - 1; j++) for (let i = 0; i < seg; i++) { const a = ab + j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } };
  // Kittel, Gürtel, Brust, Schultern, Hals, Kopf mit Haar
  ring([[0.02, 0.21, 0.175, 0.26, 1], [0.84, 0.17, 0.13, 0.46, 1], [0.97, 0.155, 0.12, 0.22, 1], [1.02, 0.16, 0.125, 0.5, 1], [1.28, 0.205, 0.135, 0.57, 1], [1.4, 0.16, 0.1, 0.6, 1], [1.44, 0.065, 0.065, 0.4, 0]], 6);
  ring([[1.42, 0.052, 0.055, 0.4, 0], [1.51, 0.064, 0.072, 0.48, 0, 0.01], [1.59, 0.084, 0.097, 0.5, 0, 0.012], [1.68, 0.082, 0.098, 0.2, 0], [1.75, 0.045, 0.056, 0.15, 0], [1.775, 0.006, 0.006, 0.14, 0]], 6);
  for (const s of [-1, 1]) ring([[0.8, 0.026, 0.03, 0.42, 0, 0.1], [0.91, 0.036, 0.038, 0.46, 0, 0.08], [0.94, 0.05, 0.055, 0.46, 1, 0.07], [1.36, 0.06, 0.064, 0.56, 1]], 3, s * 0.205, s * 0.06);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('ton', new T.Float32BufferAttribute(ton, 4)); g.setIndex(idx); return g;
}

export class Volk {
  constructor() { this.liste = []; this.netze = []; this.takt = 0; }
  // p = Füße, gier = Blick (0 = +z), art: 0 steht und redet, 1 lehnt am Geländer, 2 kniet
  dazu(p, gier, art = 0, g = 1) { this.liste.push({ p: p.clone(), gier, art, g }); }
  bauen(gruppe, feld = 90) {
    if (!this.liste.length) return;
    const geo = mensch(), m = new Stoff({ rolle: 'haut', ton: true, muster: null, volk: true });
    const t = WELT.zeit, a = attribute('wer', 'vec4'), h = zufall2(vec2(float(instanceIndex), 3.1)), art = a.x, angst = smoothstep(h.mul(0.5), h.mul(0.5).add(0.3), WELT.angst), q = positionGeometry;
    // Haltung: Beugung ab der Hüfte, Ducken staucht den Kittel, Zittern nur bei Angst
    const lehnt = step(0.5, art).mul(step(art, 1.5)), kniet = step(1.5, art), beug = mix(lehnt.mul(0.42).add(kniet.mul(0.5)).add(sin(t.mul(h.mul(0.5).add(0.5)).add(h.mul(50))).mul(0.05)), float(0.85), angst), oben = smoothstep(0.8, 1.05, q.y), y = q.y.sub(0.95).max(0);
    const klein = mix(mix(1, 0.62, kniet), 0.6, angst), wieg = sin(t.mul(h.mul(0.7).add(0.6)).add(h.mul(40))).mul(0.035).mul(q.y), zittert = sin(t.mul(31).add(h.mul(90))).mul(0.012).mul(angst).mul(q.y);
    const arm = step(0.18, abs(q.x)).mul(step(q.y, 1.2)).mul(step(0.78, q.y)).mul(smoothstep(1.3, 0.8, q.y)), heb = mix(sin(t.mul(h.mul(1.6).add(1.2)).add(h.mul(70)).add(q.x.sign())).mul(0.5).add(0.5).mul(0.24).mul(step(h, 0.55)).add(lehnt.mul(0.3)), float(0.5), angst).mul(arm);
    const by = y.mul(cos(beug)).sub(y).mul(oben), bz = y.mul(sin(beug)).mul(oben);
    // Die Instanz hat den Menschen schon gestellt (positionLocal): der Versatz wird mit ihr gedreht, a.zw = Sinus und Kosinus der Blickrichtung
    const dx = wieg.add(zittert), dy = q.y.min(0.95).mul(klein.sub(1)).add(by).add(heb), dz = bz.add(heb.mul(0.8)).sub(angst.mul(a.y));
    m.positionNode = positionLocal.add(vec3(dx.mul(a.w).add(dz.mul(a.z)), dy, dz.mul(a.w).sub(dx.mul(a.z))));
    const felder = new Map(), o = new T.Object3D(); for (const q of this.liste) { const k = Math.floor(q.p.x / feld) + ',' + Math.floor(q.p.z / feld); felder.has(k) ? felder.get(k).push(q) : felder.set(k, [q]); }
    for (const L of felder.values()) { const g = geo.clone(), wer = new Float32Array(L.length * 4), n = new T.InstancedMesh(g, m, L.length);
      L.forEach((q, k) => { o.position.copy(q.p); o.rotation.y = q.gier; o.scale.setScalar(q.g); o.updateMatrix(); n.setMatrixAt(k, o.matrix); wer.set([q.art, q.weich ?? 1.1, Math.sin(q.gier), Math.cos(q.gier)], k * 4); }); g.setAttribute('wer', new T.InstancedBufferAttribute(wer, 4));
      n.computeBoundingSphere(); n.boundingSphere.radius += 2; n.receiveShadow = true; n.castShadow = false; gruppe.add(n); this.netze.push(n); }
  }
  // Aus der Ferne sind es nur noch Punkte: dann reichen die Lichter in den Fenstern
  bild(kamera) { if (this.takt++ % 12) return; for (const n of this.netze) n.visible = n.boundingSphere.center.distanceTo(kamera.position) < 175 + n.boundingSphere.radius; }
}
