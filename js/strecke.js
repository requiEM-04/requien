// Lauf-Wände und Gleit-Schienen (M2): Form, Abfrage und Bild. Die Bewegung selbst steckt in steuerung.js (wandSchritt, gleitSchritt).
// Look (Stil-Blatt 1, 5): beides trägt Signalorange, weil die Bewegung es nutzt. Lauf-Wände mit orangem Markierungsstreifen,
// Schienen als Rohr mit dunklem Rand und orangem Kern (wie das Seil).
import * as T from 'drei';
import { PALETTE } from './farben.js?v=v0.16';
import { WELT, toon, dunst } from './stoffe.js?v=v0.16';
import { rauschKarte } from './rauschbild.js?v=v0.16';
import { Bau } from './baukasten.js?v=v0.16';

// Lauf-Wand: senkrechte Fläche von a nach b (waagrecht, x/z), Normale n zeigt zur Läuferseite, Höhe y0 … y1
export class Laufwand {
  constructor(a, b, n, y0, y1) {
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
    this.a = { x: a.x, z: a.z }; this.len = l; this.t = { x: dx / l, z: dz / l };
    const nl = Math.hypot(n.x, n.z); this.n = { x: n.x / nl, z: n.z / nl };
    this.y0 = y0; this.y1 = y1;
  }
  // Lage des Fußpunkts zur Wand: s entlang (m ab a), d Abstand von der Fläche (m, positiv auf der Läuferseite)
  lage(f) {
    const rx = f.x - this.a.x, rz = f.z - this.a.z;
    return { s: rx * this.t.x + rz * this.t.z, d: rx * this.n.x + rz * this.n.z };
  }
  // trägt die Wand die Figur hier? (Fuß in der Höhe der Wand, nicht am Ende, nah genug)
  traegt(f, radius, rand = 0.35) {
    const { s, d } = this.lage(f);
    return s > 0.2 && s < this.len - 0.2 && d > -0.05 && d < radius + rand && f.y > this.y0 - 0.3 && f.y < this.y1 - 1.0;
  }
}

// Gleit-Schiene: Linienzug aus Punkten (Vector3), Länge je Stück vorberechnet
export class Schiene {
  constructor(punkte) {
    this.p = punkte;
    this.l = [];
    for (let i = 0; i < punkte.length - 1; i++) this.l.push(punkte[i].distanceTo(punkte[i + 1]));
    this._a = new T.Vector3();
  }
  // nächster Punkt zum Fußpunkt f, nur waagrecht gemessen: { i, u, p (Punkt auf der Schiene), dh (waagrechter Abstand) }
  naechster(f, ziel = new T.Vector3()) {
    // läuft je Schritt für jede Schiene: nur eine Rückgabe anlegen, nicht eine je Stück
    let bi = 0, bu = 0, bd = Infinity;
    for (let i = 0; i < this.p.length - 1; i++) {
      const a = this.p[i], b = this.p[i + 1], dx = b.x - a.x, dz = b.z - a.z, ll = dx * dx + dz * dz;
      const u = ll > 1e-6 ? Math.max(0, Math.min(1, ((f.x - a.x) * dx + (f.z - a.z) * dz) / ll)) : 0;
      const px = a.x + dx * u, pz = a.z + dz * u, dh = (f.x - px) * (f.x - px) + (f.z - pz) * (f.z - pz);
      if (dh < bd) { bi = i; bu = u; bd = dh; }
    }
    return { i: bi, u: bu, dh: Math.sqrt(bd), p: this.punkt(bi, bu, ziel) };
  }
  punkt(i, u, ziel = new T.Vector3()) { return ziel.lerpVectors(this.p[i], this.p[i + 1], u); }
  // Richtung des Stücks i (normiert, in Laufrichtung der Punkte)
  richtung(i, ziel = new T.Vector3()) { return ziel.subVectors(this.p[i + 1], this.p[i]).normalize(); }
  // um weg Meter entlang laufen (dir +1 / -1); gibt { i, u, ende } zurück (ende: über ein Ende hinaus)
  weiter(i, u, dir, weg) {
    let rest = weg;
    while (rest > 0) {
      const l = this.l[i];
      if (dir > 0) {
        const bis = (1 - u) * l;
        if (rest <= bis) { u += rest / l; return { i, u, ende: false }; }
        rest -= bis; if (i + 1 >= this.l.length) return { i, u: 1, ende: true, ueber: rest }; i++; u = 0;
      } else {
        const bis = u * l;
        if (rest <= bis) { u -= rest / l; return { i, u, ende: false }; }
        rest -= bis; if (i <= 0) return { i, u: 0, ende: true, ueber: rest }; i--; u = 1;
      }
    }
    return { i, u, ende: false };
  }
}

// weiche Kurve durch Stützpunkte (Catmull-Rom), n Stücke
export function kurve(stuetzen, n = 32) {
  const c = new T.CatmullRomCurve3(stuetzen, false, 'centripetal');
  return c.getSpacedPoints(n);
}

// ---------- Bilder (v0.10) ----------
const { Fn, abs, attribute, cameraPosition, color, cos, dFdx, dFdy, float, fract, length, max, mix, positionLocal, positionWorld, sin, smoothstep, step, texture, uv, vec2, vec3, vec4 } = T.TSL;
const C = h => color(h);

// Schienen-Kern: glühende Linie, über die ruhig Lichtpulse laufen (zeigt die Richtung bergab)
let kernStoff = null;
function schienenKern() {
  if (kernStoff) return kernStoff;
  const m = kernStoff = new T.NodeMaterial(); m.lights = false; m.fog = false;
  m.colorNode = Fn(() => {
    const u = uv().x, puls = smoothstep(0.80, 0.97, fract(u.mul(0.09).sub(WELT.zeit.mul(0.55))));
    return vec4(dunst(mix(C(PALETTE.orange[1]).mul(1.25), C(PALETTE.orange[0]).mul(2.1), puls), positionWorld), 1);
  })();
  return m;
}
// Bild einer Schiene: glühender Kern auf einem dunklen Träger mit Schwellen; masten = Liste von [x, y, z, yUnten], die sie tragen
export function schieneBauen(gruppe, schiene, { bau = null, masten = [], fussBis = null } = {}) {
  const P = schiene.p, eigen = bau || new Bau(), metall = toon('eisen', { ton: true });
  // Kern mit Länge in Metern als u
  const n = P.length, S = 6, r = 0.07, pos = [], uvs = [], nor = [], idx = [];
  let s = 0;
  for (let i = 0; i < n; i++) {
    if (i) s += P[i].distanceTo(P[i - 1]);
    const d = new T.Vector3().subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(), q = new T.Vector3().crossVectors(d, new T.Vector3(0, 1, 0)).normalize(), h = new T.Vector3().crossVectors(q, d);
    for (let k = 0; k <= S; k++) { const w = k / S * Math.PI * 2, x = Math.cos(w), y = Math.sin(w); nor.push(q.x * x + h.x * y, q.y * x + h.y * y, q.z * x + h.z * y); pos.push(P[i].x + nor.at(-3) * r, P[i].y - 0.03 + nor.at(-2) * r, P[i].z + nor.at(-1) * r); uvs.push(s, k / S); }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < S; k++) { const a = i * (S + 1) + k, b = a + S + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
  gruppe.add(new T.Mesh(g, schienenKern()));
  // Träger und Schwellen
  const ab = v => new T.Vector3(v.x, v.y - 0.2, v.z);
  for (let i = 0; i < n - 1; i++) eigen.balken(metall, ab(P[i]), ab(P[i + 1]), 0.16, 0.2, { fase: 0.03 });
  s = 0;
  for (let i = 1; i < n - 1; i++) {
    s += P[i].distanceTo(P[i - 1]); if (s < 1.6) continue; s = 0;
    const d = schiene.richtung(i, new T.Vector3()), q = new T.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(0.34);
    eigen.balken(metall, ab(P[i]).add(q), ab(P[i]).sub(q), 0.12, 0.1, { fase: 0.02 });
  }
  for (const [x, y, z, yu] of masten) {
    eigen.rund(metall, x, z, 0.34, 0.2, yu, y - 0.35, { seiten: 8 });
    eigen.kiste(metall, x, z, 0.8, 0.8, y - 0.55, y - 0.3, { fase: 0.06 });
  }
  if (fussBis != null) for (let i = Math.round(n / 5); i < n - 2; i += Math.round(n / 4)) eigen.rund(metall, P[i].x, P[i].z, 0.3, 0.16, fussBis, P[i].y - 0.28, { seiten: 8 });
  if (!bau) eigen.backen(gruppe);
}

// Lauf-Wand: aufgemalter Streifen mit zwei leuchtenden Kanten und schrägen, abgelaufenen Pinselstrichen dazwischen
let wandStoff = null;
function laufwandStoff() {
  if (wandStoff) return wandStoff;
  const m = wandStoff = new T.NodeMaterial(); m.lights = false; m.fog = false; m.alphaTest = 0.5; m.side = T.DoubleSide;
  m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
  const q = uv(), h = float(3.2);
  const r = texture(rauschKarte(), q.mul(vec2(0.05, 0.09))).r, fein = texture(rauschKarte(), q.mul(vec2(0.31, 0.05))).b;
  const pix = max(length(dFdx(q)), length(dFdy(q)));
  const kante = step(q.y, 0.09).add(step(h.sub(0.09), q.y)).clamp(0, 1);
  // schmale Winkel, die in Laufrichtung zeigen, je zwei als Paar
  const w = fract(q.x.add(abs(q.y.sub(h.mul(0.5))).mul(0.62)).div(2.4)).mul(2.4);
  const strich = step(w, 0.3).add(step(0.62, w).mul(step(w, 0.8))).mul(step(0.55, q.y)).mul(step(q.y, h.sub(0.55)));
  const alt = step(0.38, r.mul(0.75).add(fein.mul(0.35)));
  m.colorNode = Fn(() => vec4(dunst(mix(mix(C(PALETTE.orange[2]), C(PALETTE.orange[1]), 0.45).mul(0.85), C(PALETTE.orange[1]).mul(1.35), kante), positionWorld), 1))();
  m.opacityNode = max(kante, strich.mul(alt));
  return m;
}
export function wandMarkieren(gruppe, w, { hoehe = null } = {}) {
  const y = hoehe ?? w.y0 + 1.3, g = new T.PlaneGeometry(1, 1), H = 3.2;
  const a = w.a, b = { x: w.a.x + w.t.x * w.len, z: w.a.z + w.t.z * w.len }, o = 0.03;
  const p = g.attributes.position, u = g.attributes.uv;
  [[a, 1], [b, 1], [a, 0], [b, 0]].forEach(([q, oben], i) => { p.setXYZ(i, q.x + w.n.x * o, y + oben * H, q.z + w.n.z * o); u.setXY(i, i % 2 ? w.len : 0, oben * H); });
  g.computeBoundingSphere();
  const m = new T.Mesh(g, laufwandStoff()); gruppe.add(m);
  return m;
}

// Anker: glühender Ring um einen Kern, dreht sich langsam; alle Anker der Karte in zwei Zeichenaufrufen
// lichter = Lichthof je Anker, weit = Sichtweite: dahinter schrumpfen sie weg (Karten mit tausenden Ankern)
export function ankerFeld(gruppe, punkte, { lichter = null, weit = 0 } = {}) {
  if (!punkte.length) return;
  const viele = punkte.length > 400, o = new T.Object3D(), mitten = new Float32Array(punkte.length * 3);
  punkte.forEach((p, i) => mitten.set([p.x, p.y, p.z], i * 3));
  const mitte = attribute('mitte', 'vec3'), d = positionLocal.sub(mitte), w = WELT.zeit.mul(0.7).add(mitte.x.mul(1.3)).add(mitte.z.mul(0.7)), c = cos(w), s = sin(w);
  const g0 = weit ? smoothstep(weit, weit * 0.7, length(cameraPosition.sub(mitte))) : 1;
  for (const [g, farbe, kraft] of [[new T.TorusGeometry(0.62, 0.075, viele ? 4 : 6, viele ? 12 : 20), PALETTE.orange[1], 1.5], [new T.OctahedronGeometry(0.27, 0), PALETTE.orange[0], 1.9]]) {
    const m = new T.NodeMaterial(); m.lights = false; m.fog = false;
    m.colorNode = Fn(() => vec4(dunst(C(farbe).mul(kraft), positionWorld), 1))();
    m.positionNode = mitte.add(vec3(d.x.mul(c).add(d.z.mul(s)), d.y, d.z.mul(c).sub(d.x.mul(s))).mul(g0));
    g.setAttribute('mitte', new T.InstancedBufferAttribute(mitten, 3));
    const im = new T.InstancedMesh(g, m, punkte.length);
    punkte.forEach((p, i) => { o.position.copy(p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.frustumCulled = false; gruppe.add(im);
  }
  if (lichter) for (const p of punkte) lichter.schein(p, 1.7, PALETTE.orange[1], 0.55, weit);
}
