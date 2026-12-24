// Sternlichter: acht gefallene Sterne in Verstecken abseits der Wege (vier je Viertel). Wer eins berührt, schickt es zurück an den
// Himmel; dort setzen sie nach und nach das Sternbild „Der Anker“ zusammen (blasse Punkte zeigen, was noch fehlt).
// Mit allen acht wird der Schal golden (start.js). Gespeichert im Browser unter vaultline.sterne.<karte>, nach Namen,
// damit später Verstecke dazukommen oder umziehen können.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=v0.13';
import { glut, WELT } from './stoffe.js?v=v0.13';

const RADIUS = 1.9, FLUG = 1.7;
// Sternbild in Grad um seine Mitte: ein V an einem Seil, darüber der Ring, darunter das Lot; Linien verbinden Nachbarn
const BILD = [[-8.5, 5.5], [-4.6, -0.6], [0, -7], [4.6, -0.6], [8.5, 5.5], [0, 10], [0, 2.6], [0, -12]], LINIEN = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 2], [2, 7]];
const MITTE = { gier: 0.66, hoch: 0.60 }, FERN = 880;
// Hinweise für die Pause, solange ein Versteck nicht gefunden ist
const RAT = {
  'Das Hängegerüst': 'Am Start: Schau über die linke Dachkante hinunter.',
  'Der Sims unter der Uhr': 'Vom untersten Gerüst am Glockenturm zum großen Zifferblatt.',
  'Der Taubenschlag': 'Ein Schlag auf dem Dach weit im Westen. Die Tür liegt hinten.',
  'Die Sternwarte': 'Unter einer Patina-Haube ganz im Südosten.',
  'Der Wetterballon': 'Draußen vor den Speichern. Ein Sprungtuch zielt darauf.',
  'Das Laternenhaus': 'Wo im Windhafen das Licht wohnt.',
  'Die Kajüte des Kapitäns': 'An Bord des Nachtfalters, hinter dem Heck.',
  'Der Werkboden unter dem Kiel': 'Fall in der Werft durch die Lücke zwischen den Kielstücken.',
};

function sternForm(zacken = 4, r = 0.55, innen = 0.17, dick = 0.15) {
  const p = [], n = zacken * 2, P = i => { const a = i / n * Math.PI * 2 + Math.PI / 2, q = i % 2 ? innen : r; return [Math.cos(a) * q, Math.sin(a) * q, 0]; };
  for (let i = 0; i < n; i++) for (const s of [1, -1]) { const a = P(i), b = P(i + 1), m = [0, 0, dick * s]; p.push(...m, ...(s > 0 ? a : b), ...(s > 0 ? b : a)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

export class Geheimnisse {
  constructor(szene, sterne, { karte = 'viertel' } = {}) {
    this.sterne = sterne; this.schluessel = 'vaultline.sterne.' + karte; let g = [];
    try { g = JSON.parse(localStorage.getItem(this.schluessel) || '[]'); } catch (e) { /* ohne Speicher */ }
    this.gefunden = new Set((Array.isArray(g) ? g : []).filter(n => sterne.some(s => s.name === n)));
    const form = sternForm(), kern = glut('#FFFFFF', 1.7), ringF = new T.TorusGeometry(0.78, 0.028, 5, 28), ring = glut(PALETTE.gold[0], 1.5);
    this.netze = sterne.map(s => { const n = new T.Group(); n.add(new T.Mesh(form, kern), new T.Mesh(ringF, ring)); n.children[1].rotation.x = 1.2; n.position.copy(s.p); n.visible = !this.gefunden.has(s.name); szene.add(n); return n; });
    this.fluege = [];
    // Sternbild: Punkte und Linien in einem Netz, das der Kamera folgt
    const pos = [], an = this.an = [];
    const lage = ([x, y]) => { const k = Math.PI / 180, a = MITTE.gier + x * k, h = MITTE.hoch + y * k; return new T.Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)).multiplyScalar(FERN); };
    const o = new T.Object3D(), f2 = sternForm(4, 13, 2.6, 0), q = f2.attributes.position, v = new T.Vector3();
    this.teile = [];
    BILD.forEach((b, i) => { const p = lage(b); o.position.copy(p); o.lookAt(0, 0, 0); o.updateMatrix(); const ab = pos.length / 3; for (let k = 0; k < q.count; k++) { v.fromBufferAttribute(q, k).applyMatrix4(o.matrix); pos.push(v.x, v.y, v.z); an.push(0); } this.teile.push({ ab, n: q.count, i }); });
    for (const [i, j] of LINIEN) { const a = lage(BILD[i]), b = lage(BILD[j]), d = b.clone().sub(a).normalize(), s = new T.Vector3().crossVectors(d, a).normalize().multiplyScalar(0.75); a.addScaledVector(d, 19); b.addScaledVector(d, -19); const ab = pos.length / 3; for (const [e, k] of [[a, 1], [b, 1], [b, -1], [a, 1], [b, -1], [a, -1]]) { v.copy(e).addScaledVector(s, k); pos.push(v.x, v.y, v.z); an.push(0); } this.teile.push({ ab, n: 6, i, j }); }
    const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); this.anA = new T.Float32BufferAttribute(an, 1); g2.setAttribute('an', this.anA);
    const { attribute, color, float, mix, sin, positionGeometry, varying, vec4, Fn } = T.TSL, m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.transparent = true; m.depthWrite = false; m.side = T.DoubleSide;
    const w = varying(attribute('an', 'float'));
    m.colorNode = Fn(() => vec4(mix(color(PALETTE.stern), color(PALETTE.gold[0]).mul(1.6), w), w.mul(sin(WELT.zeit.mul(1.7).add(positionGeometry.x.mul(0.05))).mul(0.12).add(0.88)).mul(float(1))))();
    this.himmel = new T.Mesh(g2, m); this.himmel.frustumCulled = false; this.himmel.renderOrder = -5; szene.add(this.himmel);
    this.zeichnen();
  }
  get anzahl() { return this.gefunden.size; }
  get alle() { return this.gefunden.size === this.sterne.length; }
  zeichnen() {
    // die Reihenfolge am Himmel folgt der Zahl der Funde, so wächst das Bild immer zusammenhängend
    const n = this.gefunden.size, folge = [2, 1, 0, 3, 4, 6, 5, 7], hell = new Set(folge.slice(0, n));
    for (const t of this.teile) { const w = t.j === undefined ? (hell.has(t.i) ? 1 : 0.2) : hell.has(t.i) && hell.has(t.j) ? 0.55 : 0; for (let k = 0; k < t.n; k++) this.anA.setX(t.ab + k, w); }
    this.anA.needsUpdate = true;
  }
  schritt(fuss) {
    for (let i = 0; i < this.sterne.length; i++) {
      const s = this.sterne[i]; if (this.gefunden.has(s.name) || Math.hypot(fuss.x - s.p.x, fuss.y + 0.9 - s.p.y, fuss.z - s.p.z) > RADIUS) continue;
      this.gefunden.add(s.name); this.fluege.push({ i, t: 0 });
      try { localStorage.setItem(this.schluessel, JSON.stringify([...this.gefunden])); } catch (e) { /* ohne Speicher */ }
      return s;
    }
    return null;
  }
  bild(dt, kamera, ruhig) {
    this.himmel.position.copy(kamera.position);
    const t = WELT.zeit.value;
    this.netze.forEach((n, i) => { if (!n.visible) return; n.rotation.y = ruhig ? 0 : t * 1.1 + i; n.position.y = this.sterne[i].p.y + (ruhig ? 0 : Math.sin(t * 1.5 + i) * 0.1); });
    for (const f of this.fluege) { f.t += dt; const u = f.t / FLUG, n = this.netze[f.i]; n.position.y = this.sterne[f.i].p.y + u * u * u * 170; n.scale.set(1 - u * 0.4, 1 + u * 2.4, 1 - u * 0.4); if (u >= 1) { n.visible = false; f.fertig = true; this.zeichnen(); } }
    if (this.fluege.length) this.fluege = this.fluege.filter(f => !f.fertig);
  }
  // Liste für die Pause: Name, wenn gefunden, sonst der Hinweis
  liste() { return this.sterne.map(s => ({ da: this.gefunden.has(s.name), text: this.gefunden.has(s.name) ? s.name : RAT[s.name] || 'Noch nicht gefunden' })); }
}
