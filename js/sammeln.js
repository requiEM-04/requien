// Sammelsachen (Stil-Blatt 4): schwebende, geschliffene Goldsplitter, um die drei kleine Scherben kreisen. Aus der Ferne steht
// ein kurzer Lichtstrich darüber, der verschwindet, sobald man nah ist. Einsammeln im Vorbeilaufen: der Splitter fliegt das
// letzte Stück zur Figur. Zähler oben links, Fortschritt bleibt im Browser gespeichert (vaultline.sammel.<karte>).
// Alle Splitter sind zusammen zwei Zeichenaufrufe (v0.10, vorher über 200).
import * as T from 'drei';
import { PALETTE } from './farben.js?v=v0.17';
import { WELT } from './stoffe.js?v=v0.17';

const RADIUS = 2.0;     // Abstand Brustmitte → Splitter, ab dem er eingesammelt wird
const FLUG = 0.16;      // s: so lange fliegt er zur Figur
const KETTE = 4;        // s: so lange zählt der nächste Splitter zur selben Tonfolge
const { Fn, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, color, cos, cross, dot, float, length, max, mix, normalize, normalGeometry, positionGeometry, sin, smoothstep, step, uniform, varying, vec3, vec4 } = T.TSL;

// Splitter (teil 0) und drei Scherben (teil 1 … 3) als eine Form mit harten Flächen
function form() {
  const pos = [], nor = [], teil = [], A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), N = new T.Vector3();
  const tri = (a, b, c, t) => { A.fromArray(a); B.fromArray(b); C.fromArray(c); N.subVectors(B, A).cross(C.clone().sub(A)).normalize(); for (const v of [a, b, c]) { pos.push(...v); nor.push(N.x, N.y, N.z); teil.push(t); } };
  const stein = (m, r, h, seiten, t) => {
    // langer Kristall: Spitze, zwei versetzte Kränze, Spitze
    const k = (y, rr, v) => Array.from({ length: seiten }, (_, i) => { const w = (i + v) / seiten * Math.PI * 2; return [m[0] + Math.cos(w) * rr, m[1] + y, m[2] + Math.sin(w) * rr]; });
    const o = [m[0], m[1] + h, m[2]], u = [m[0], m[1] - h * 0.82, m[2]], a = k(h * 0.34, r * 0.86, 0), b = k(-h * 0.1, r, 0.5);
    for (let i = 0; i < seiten; i++) { const j = (i + 1) % seiten; tri(o, a[j], a[i], t); tri(a[i], a[j], b[i], t); tri(a[j], b[j], b[i], t); tri(b[i], b[j], u, t); }
  };
  stein([0, 0, 0], 0.27, 0.6, 5, 0);
  for (let i = 0; i < 3; i++) { const w = i / 3 * Math.PI * 2; stein([Math.cos(w) * 0.58, (i - 1) * 0.12, Math.sin(w) * 0.58], 0.05, 0.17, 3, 1 + i); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('teil', new T.Float32BufferAttribute(teil, 1));
  return g;
}

export class Sammeln {
  constructor(szene, punkte, { karte = 'viertel', anzeige = null } = {}) {
    this.punkte = punkte; this.schluessel = 'vaultline.sammel.' + karte; this.anzeige = anzeige;
    let gefunden = [];
    try { gefunden = JSON.parse(localStorage.getItem(this.schluessel) || '[]'); } catch (e) { /* ohne Speicher */ }
    this.gefunden = new Set(Array.isArray(gefunden) ? gefunden.filter(i => Number.isInteger(i) && i >= 0 && i < punkte.length) : []);
    this.kette = 0; this.ketteT = 9; this.neu = -1; this.neuP = new T.Vector3(); this.ruhig = uniform(1);
    this.fluege = []; this.bereich = [0, punkte.length];   // welcher Teil gerade angezeigt wird (Bezirk)

    const n = punkte.length, lage = this.lage = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); lage.setUsage(T.DynamicDrawUsage);
    punkte.forEach((p, i) => lage.setXYZW(i, p.x, p.y, p.z, this.gefunden.has(i) ? 0 : 1));
    const f = form(), g = new T.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'teil']) g.setAttribute(k, f.attributes[k]); g.setAttribute('lage', lage); g.instanceCount = n;
    const a = attribute('lage', 'vec4'), teil = attribute('teil', 'float'), ph = a.x.mul(0.7).add(a.z.mul(1.3));
    const dreh = (v, w) => vec3(v.x.mul(cos(w)).add(v.z.mul(sin(w))), v.y, v.z.mul(cos(w)).sub(v.x.mul(sin(w))));
    // Splitter dreht langsam, Scherben schneller und gegenläufig; aus der Ferne etwas größer, damit er sichtbar bleibt
    const w = mix(WELT.zeit.mul(0.9), WELT.zeit.mul(-1.9), step(0.5, teil)).mul(this.ruhig).add(ph);
    const weg = length(cameraPosition.sub(a.xyz)), gross = a.w.mul(clamp(weg.div(38), 1, 2.6)).mul(1.12);
    const schweb = sin(WELT.zeit.mul(1.7).add(ph)).mul(0.13).add(step(0.5, teil).mul(sin(WELT.zeit.mul(2.6).add(teil.mul(2.1))).mul(0.1))).mul(this.ruhig);
    const m = new T.NodeMaterial(); m.lights = false; m.fog = false;
    const p = a.xyz.add(dreh(positionGeometry, w).mul(gross)).add(vec3(0, schweb, 0));
    m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p, 1)));
    const vp = varying(p), vn = varying(dreh(normalGeometry, w)), vy = varying(positionGeometry.y);
    m.colorNode = Fn(() => {
      // drei harte Töne nach Lage der Fläche, dazu ein Lichtblitz, wenn eine Fläche den Mond spiegelt; leuchtet von selbst
      const N = normalize(vn), V = normalize(cameraPosition.sub(vp)), l = dot(N, normalize(vec3(-0.4, 0.75, -0.3))).mul(0.6).add(dot(N, V).mul(0.45));
      const c = mix(color(PALETTE.gold[2]), color(PALETTE.gold[1]), step(0.16, l)).toVar();
      c.assign(mix(c, color(PALETTE.gold[0]), step(0.58, l)));
      c.mulAssign(mix(1.05, 1.5, step(0.16, l)));
      const blitz = step(0.965, dot(N, normalize(V.add(vec3(-0.33, 0.62, -0.70)))));
      c.addAssign(vec3(1.1, 1.0, 0.8).mul(blitz));
      return vec4(c, 1);
    })();
    this.netz = new T.Mesh(g, m); this.netz.frustumCulled = false; szene.add(this.netz);

    // Lichtstrich nach oben: nur aus der Ferne, kurz, spitz
    const q = new T.PlaneGeometry(2, 1); q.translate(0, 0.5, 0);
    const sg = new T.InstancedBufferGeometry(); sg.index = q.index; sg.setAttribute('position', q.attributes.position); sg.setAttribute('lage', lage); sg.instanceCount = n;
    const sm = new T.NodeMaterial(); sm.lights = false; sm.fog = false; sm.transparent = true; sm.depthWrite = false; sm.side = T.DoubleSide;
    const auf = smoothstep(16, 42, weg).mul(a.w), zu = cameraPosition.sub(a.xyz), quer = normalize(vec3(zu.z, 0, zu.x.negate()));
    const breit = max(float(0.045), weg.mul(0.0011)).mul(float(1).sub(positionGeometry.y.mul(0.8)));
    sm.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(a.xyz.add(vec3(0, positionGeometry.y.mul(7).mul(auf).add(gross.mul(0.75)), 0)).add(quer.mul(positionGeometry.x.mul(breit))), 1)));
    const sy = varying(positionGeometry.y), sa = varying(auf);
    sm.colorNode = Fn(() => vec4(mix(color(PALETTE.gold[0]), color(PALETTE.gold[1]), step(0.25, sy)).mul(1.15), sa.mul(float(1).sub(sy)).mul(0.5)))();
    this.strich = new T.Mesh(sg, sm); this.strich.frustumCulled = false; this.strich.renderOrder = 1; szene.add(this.strich);

    this._b = new T.Vector3();
    this.anzeigen();
  }
  get anzahl() { return this.gefunden.size; }
  // Funde im Bereich [von, bis)
  zahl([von, bis] = this.bereich) { let n = 0; for (const i of this.gefunden) if (i >= von && i < bis) n++; return n; }
  zeigeBereich(b) { this.bereich = b; this.anzeigen(); }
  anzeigen() {
    if (!this.anzeige) return;
    const n = this.zahl(), alle = this.bereich[1] - this.bereich[0];
    this.anzeige.querySelector('b').textContent = n;
    this.anzeige.querySelector('span').textContent = '/ ' + alle;
    this.anzeige.style.setProperty('--anteil', (n / alle * 100).toFixed(1) + '%');
    this.anzeige.classList.toggle('alle', n === alle);
  }
  zuruecksetzen() {
    this.gefunden.clear(); this.fluege.length = 0;
    this.punkte.forEach((p, i) => this.lage.setXYZW(i, p.x, p.y, p.z, 1)); this.lage.needsUpdate = true;
    try { localStorage.removeItem(this.schluessel); } catch (e) { /* ohne Speicher */ }
    this.anzeigen();
  }
  // je Schritt: einsammeln (Brustmitte der Figur), gibt den Index zurück oder -1; kette = Stelle in der laufenden Tonfolge
  schritt(fuss, dt = 1 / 60) {
    this.neu = -1; this.ketteT += dt;
    const b = this._b.set(fuss.x, fuss.y + 0.9, fuss.z);
    for (let i = 0; i < this.punkte.length; i++) {
      if (this.gefunden.has(i) || b.distanceToSquared(this.punkte[i]) >= RADIUS * RADIUS) continue;
      this.gefunden.add(i); this.neu = i; this.neuP.copy(this.punkte[i]);
      this.kette = this.ketteT < KETTE ? this.kette + 1 : 0; this.ketteT = 0;
      this.fluege.push({ i, t: 0 });
      try { localStorage.setItem(this.schluessel, JSON.stringify([...this.gefunden])); } catch (e) { /* ohne Speicher */ }
      this.anzeigen();
      if (this.anzeige) { this.anzeige.classList.remove('neu'); void this.anzeige.offsetWidth; this.anzeige.classList.add('neu'); }
      return i;
    }
    return -1;
  }
  // je Bild: eingesammelte Splitter fliegen zur Brust und verschwinden
  bild(dt, fuss, ruhig = false) {
    this.ruhig.value = ruhig ? 0 : 1;
    if (!this.fluege.length) return;
    for (const f of this.fluege) {
      f.t += dt; const u = Math.min(1, f.t / FLUG), p = this.punkte[f.i], e = u * u;
      this.lage.setXYZW(f.i, p.x + (fuss.x - p.x) * e, p.y + (fuss.y + 0.95 - p.y) * e, p.z + (fuss.z - p.z) * e, u >= 1 ? 0 : 1 - u * 0.6);
    }
    this.fluege = this.fluege.filter(f => f.t < FLUG); this.lage.needsUpdate = true;
  }
}
