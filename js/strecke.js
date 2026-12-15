// Lauf-Wände und Gleit-Schienen (M2): Form, Abfrage und Bild. Die Bewegung selbst steckt in steuerung.js (wandSchritt, gleitSchritt).
// Look (Stil-Blatt 1, 5): beides trägt Signalorange, weil die Bewegung es nutzt. Lauf-Wände mit orangem Markierungsstreifen,
// Schienen als Rohr mit dunklem Rand und orangem Kern (wie das Seil).
import * as T from 'drei';
import { PALETTE } from './farben.js?v=v0.7';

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
    let best = null;
    for (let i = 0; i < this.p.length - 1; i++) {
      const a = this.p[i], b = this.p[i + 1], dx = b.x - a.x, dz = b.z - a.z, ll = dx * dx + dz * dz;
      const u = ll > 1e-6 ? Math.max(0, Math.min(1, ((f.x - a.x) * dx + (f.z - a.z) * dz) / ll)) : 0;
      const px = a.x + dx * u, pz = a.z + dz * u, dh = Math.hypot(f.x - px, f.z - pz);
      if (!best || dh < best.dh) best = { i, u, dh };
    }
    best.p = this.punkt(best.i, best.u, ziel);
    return best;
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

// Bild der Schiene: Rohr mit dunklem Rand und orangem Kern, auf Stützen alle ~8 m (nur Bild, ohne Collider)
export function schieneBauen(gruppe, schiene, { stuetzen = true } = {}) {
  const kurveObj = new T.CatmullRomCurve3(schiene.p, false, 'catmullrom', 0);
  const n = Math.max(8, schiene.p.length * 3);
  const rand = new T.Mesh(new T.TubeGeometry(kurveObj, n, 0.075, 6, false), new T.MeshStandardMaterial({ color: PALETTE.orange[2], roughness: 0.7 }));
  const kern = new T.Mesh(new T.TubeGeometry(kurveObj, n, 0.045, 6, false), new T.MeshBasicMaterial({ color: PALETTE.orange[0] }));
  kern.position.y = 0.04; rand.castShadow = true;
  gruppe.add(rand, kern);
  if (stuetzen) {
    const mat = new T.MeshStandardMaterial({ color: PALETTE.metall[2], roughness: 0.8 });
    let weg = 0, naechste = 0;
    for (let i = 0; i < schiene.p.length - 1; i++) {
      while (naechste <= weg + schiene.l[i]) {
        const p = schiene.punkt(i, (naechste - weg) / schiene.l[i]);
        if (p.y > 0.6) { const s = new T.Mesh(new T.BoxGeometry(0.12, p.y - 0.08, 0.12), mat); s.position.set(p.x, (p.y - 0.08) / 2, p.z); s.castShadow = true; gruppe.add(s); }
        naechste += 8;
      }
      weg += schiene.l[i];
    }
  }
}

// Markierungsstreifen auf einer Lauf-Wand (Signalorange): zwei waagrechte Bänder auf der Läuferseite
export function wandMarkieren(gruppe, w) {
  const mat = new T.MeshBasicMaterial({ color: PALETTE.orange[1] });
  for (const h of [w.y0 + 1.1, w.y0 + 2.4]) {
    if (h > w.y1 - 0.2) continue;
    const m = new T.Mesh(new T.PlaneGeometry(w.len - 0.4, 0.14), mat);
    m.position.set(w.a.x + w.t.x * w.len / 2 + w.n.x * 0.012, h, w.a.z + w.t.z * w.len / 2 + w.n.z * 0.012);
    m.rotation.y = Math.atan2(w.n.x, w.n.z);
    gruppe.add(m);
  }
}
