// Wunden, die man einem Requiem schlägt: ein klaffender Schnitt mit zerfetztem Rand, nassem Fleisch darin und Blut, das am Körper hinunterläuft.
// Sie sitzen in der Ruhehaltung des Modells fest und machen darum jede Bewegung mit. Alle Requien einer Farbe teilen sich einen Stoff,
// die Werte gibt jedes Netz beim Zeichnen selbst herein (onObjectUpdate). Vier Plätze: Nacken, zwei Knie oder Masken, Hand.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=r0.7';
import { WELT } from './stoffe.js?v=r0.7';
import { rauschKarte } from './rauschbild.js?v=r0.7';

const { abs, attribute, cameraPosition, color, dot, float, length, max, mix, normalWorld, normalize, positionGeometry, positionWorld, pow, reflect, smoothstep, step, texture, uniform, varying, vec2, vec3 } = T.TSL;
const PLATZ = 4, LEER = new T.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), C = h => color(h);
// Spalte i: Ort (Ruhehaltung) + halbe Länge des Schnitts; Achse des Glieds (der Schnitt läuft quer dazu) + Stärke 0 … 1,6
const ORT = uniform(LEER.clone()).onObjectUpdate(({ object }) => object.userData.wunden?.ort || LEER);
const ART = uniform(LEER.clone()).onObjectUpdate(({ object }) => object.userData.wunden?.art || LEER);

// c: fertig beleuchtete Farbe der Rinde oder Maske, vor dem Dunst
export function wundenStoff(c) {
  const p = varying(positionGeometry), roh = texture(rauschKarte(), p.xy.mul(0.13).add(p.z.mul(vec2(0.09, 0.06)))).rgb.toVar(), faser = texture(rauschKarte(), vec2(p.x.add(p.z).mul(0.9), p.y.mul(0.12))).g;
  const laengs = p.x.add(p.z.mul(0.8)).add(roh.r.sub(0.5).mul(0.35)), bahn = texture(rauschKarte(), vec2(laengs.mul(0.62), 0.31)).rgb.toVar(), spritz = texture(rauschKarte(), p.xy.mul(0.34).add(p.z.mul(vec2(0.21, 0.27)))).g;
  const licht = smoothstep(0.01, 0.34, dot(c, vec3(0.3, 0.55, 0.15))).mul(0.8).add(0.34).toVar(), blut = float(0).toVar(), wunde = float(0).toVar(), rand = float(0).toVar(), tief = float(1).toVar();
  for (let i = 0; i < PLATZ; i++) {
    const O = ORT.element(i), A = ART.element(i), d = p.sub(O.xyz), h = dot(d, A.xyz), q = abs(h.add(roh.r.sub(0.5).mul(O.w).mul(0.5))), seit = length(d.sub(A.xyz.mul(h))).div(max(O.w, 0.001));
    const breit = A.w.mul(O.w).mul(0.17).mul(max(float(1).sub(seit.mul(seit)), 0)).mul(roh.g.mul(0.9).add(0.5)), da = step(0.004, breit);
    const innen = smoothstep(breit, breit.mul(0.78), q).mul(da); wunde.assign(max(wunde, innen)); tief.assign(mix(tief, q.div(max(breit, 0.001)), innen));
    rand.assign(max(rand, smoothstep(breit.mul(1.9).add(O.w.mul(0.05)), breit, q).mul(da)));
    // Blut läuft nach unten, jede Bahn verschieden weit; rund um den Schnitt ist alles verschmiert
    const lang = A.w.mul(O.w).mul(pow(bahn.r, 2).mul(9).sub(1.1)), ab = d.y.negate(), nah = smoothstep(0.02, -0.02, length(d.xz).div(max(O.w, 0.001)).sub(bahn.b.mul(0.5).add(0.62)));
    blut.assign(max(blut, smoothstep(lang, lang.mul(0.93), ab).mul(smoothstep(-0.04, 0.02, ab.div(max(O.w, 0.001)))).mul(nah).mul(step(0.01, A.w))));
    blut.assign(max(blut, smoothstep(0.62, 0.68, spritz.add(A.w.mul(0.3)).sub(length(d).div(max(O.w, 0.001)).mul(0.3))).mul(step(0.01, A.w)).mul(smoothstep(1.7, 1.2, length(d).div(max(O.w, 0.001))))));
  }
  const ganz = varying(attribute('wunde', 'vec4')).w; blut.mulAssign(ganz); wunde.mulAssign(ganz); rand.mulAssign(ganz);   // Stoff über der Wunde bleibt heil (riese.js)
  const V = normalize(cameraPosition.sub(positionWorld)), nass = pow(max(dot(reflect(V.negate(), normalize(normalWorld.add(roh.sub(0.5).mul(0.7)))), WELT.sonne), 0), 14).mul(0.5).add(pow(float(1).sub(max(dot(normalWorld, V), 0)), 4).mul(0.12));
  const glanz = C(PALETTE.sonnlicht).mul(nass).mul(licht);
  c.assign(mix(c, mix(C(PALETTE.blut[1]), C(PALETTE.blut[2]), bahn.g.mul(0.5)).mul(licht).add(glanz.mul(0.6)), blut.mul(0.94)));
  c.assign(mix(c, mix(C(PALETTE.fleisch[1]), C(PALETTE.narbe[0]), faser.mul(0.8)).mul(licht), rand.mul(0.85)));
  const fleisch = mix(mix(C(PALETTE.blut[2]), C(PALETTE.fleisch[1]), smoothstep(0.15, 0.75, tief)), C(PALETTE.fleisch[0]), faser.mul(faser).mul(smoothstep(0.35, 0.95, tief)));
  c.assign(mix(c, fleisch.mul(licht).add(glanz), wunde));
}

export class Wunden {
  constructor(riese) {
    this.r = riese; this.ort = LEER.clone(); this.art = LEER.clone(); this.platz = {}; this.zahl = 0; this.soll = new Float32Array(PLATZ);
    for (const n of riese.netze) if (n.material.name !== 'glut' && n.material.o) { n.userData.wunden = this; if (n.isSkinnedMesh && !this.netz) this.netz = n; }
  }
  // Ort und Achse einer Zone in der Ruhehaltung, in den Maßen der Geometrie
  #ruhe(z) {
    const S = this.netz.skeleton; let k = z.knoten; const m = new T.Matrix4(); while (k && !S.bones.includes(k)) { m.premultiply(new T.Matrix4().compose(k.position, k.quaternion, k.scale)); k = k.parent; } if (!k) return null;
    m.premultiply(S.boneInverses[S.bones.indexOf(k)].clone().invert()).premultiply(this.netz.bindMatrix.clone().invert());
    const bis = new T.Vector3(...(z.knoten.userData.bis || [0, -1, 0])), a = new T.Vector3().applyMatrix4(m), b = bis.clone().applyMatrix4(m); return { p: a.clone().add(b).multiplyScalar(0.5), achse: b.sub(a).normalize(), r: z.knoten.userData.radius || 1 };
  }
  // Schnitt an einer Zone; ein zweiter an derselben Stelle reißt sie weiter auf
  schlagen(z, st = 0.7) {
    if (!this.netz || !z.knoten) return; let i = this.platz[z.name];
    if (i === undefined) { const R = this.#ruhe(z); if (!R) return; i = this.platz[z.name] = this.zahl++ % PLATZ; const o = this.ort.elements, a = this.art.elements; [R.p.x, R.p.y, R.p.z, R.r * 1.9].forEach((x, k) => { o[i * 4 + k] = x; }); [R.achse.x, R.achse.y, R.achse.z, 0].forEach((x, k) => { a[i * 4 + k] = x; }); this.soll[i] = 0; }
    this.soll[i] = Math.min(1.6, this.soll[i] + st); const a = this.art.elements; a[i * 4 + 3] = Math.max(a[i * 4 + 3], this.soll[i] * 0.45);
  }
  heilen() { this.platz = {}; this.zahl = 0; this.soll.fill(0); this.ort.elements.fill(0); this.art.elements.fill(0); }
  // reißt schnell auf, das Blut braucht seine Zeit nach unten
  bild(dt) { const a = this.art.elements; for (let i = 0; i < PLATZ; i++) { const j = i * 4 + 3; if (a[j] < this.soll[i]) a[j] = Math.min(this.soll[i], a[j] + dt * (a[j] < this.soll[i] * 0.7 ? 1.6 : 0.09)); } }
}
