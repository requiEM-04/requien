// Stoff der Figur: Kapuzenzipfel, zwei Mantelschöße und das Ende der Schärpe laufen der Bewegung nach.
// Regie-Blatt:
// - Der eine Moment: im schnellen Flug steht der Zipfel waagrecht nach hinten und schlägt ruhige, große Wellen, die schweren Schöße
//   heben sich und klappen beim Stehenbleiben einmal nach. So liest man Tempo und Richtung noch aus 30 m.
// - Rechnung: jede Bahn ist eine Reihe von Richtungen, eine je Glied. Die Zielrichtung kommt aus Schwere, Fahrtwind und dem eigenen
//   Schnitt (steif: so viel hält der Stoff seine genähte Form), jedes Glied strebt gefedert dorthin und folgt dabei dem Glied davor.
//   Dadurch läuft jede Bewegung vom Ansatz zur Spitze durch, und die Bahn kann nie knicken, sich dehnen oder verknoten.
// - Rumpf, Seilrad, Beine und Boden schieben die Bahn weg. Danach drehen sich die Knochen Zipfel0…, SchossL0… nach den Richtungen.
import * as T from 'drei';

const klemm = (x, a, b) => Math.max(a, Math.min(b, x)), weich = (a, b, x) => { x = klemm((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const TAKT = 1 / 120, HOECHSTENS = 8;        // feste Rechenschritte, höchstens so viele je Bild
// halb: m/s Fahrtwind, bei dem die Bahn 45° hinter der Figur steht (schwerer Stoff = mehr); feder: Eigenfrequenz am Ansatz und an der
// Spitze (rad/s); welle: Ausschlag (rad) in Ruhe und bei vollem Tempo; dreh: Verdrehung entlang der Bahn; frei: Hindernisse
const BAHNEN = [
  { name: 'Zipfel', steif: [1, 0.86, 0.42, 0.16, 0.05], halb: 6.5, feder: [19, 8], daempfung: 0.55, folgen: 0.6, welle: [0.035, 0.62], dreh: 0.35, hindernis: ['rumpf', 'rad'] },
  { name: 'SchossL', steif: [0.72, 0.34, 0.12, 0.04], halb: 11, feder: [17, 9.5], daempfung: 0.6, folgen: 0.5, welle: [0.02, 0.40], dreh: 0.22, hindernis: ['bein'] },
  { name: 'SchossR', steif: [0.72, 0.34, 0.12, 0.04], halb: 11, feder: [16.4, 9.1], daempfung: 0.6, folgen: 0.5, welle: [0.02, 0.40], dreh: 0.22, hindernis: ['bein'] },
  { name: 'Band', steif: [0.45, 0.12, 0, 0], halb: 5.5, feder: [15, 9], daempfung: 0.5, folgen: 0.5, welle: [0.04, 0.8], dreh: 0.7, hindernis: ['bein'] },
];
const WELLE = { tempo: 5.0, jeMs: 0.42, lang: 0.72 };   // Takt in Ruhe und je m/s, Versatz je Glied

export class Tuch {
  // innen: Wurzel des Modells; koerper: [{ art, von, nach, r }] Knochennamen und Radius (Modellmeter) als Hindernis
  constructor(innen, { bahnen = BAHNEN, koerper = KOERPER } = {}) {
    this.innen = innen;
    this.wind = new T.Vector3(0.9, 0, 0.5);  // sanfter Wind (m/s), von außen setzbar
    this.zeit = 7; this.takt = 0;
    this.bahnen = [];
    for (const [nr, art] of bahnen.entries()) {
      const glieder = [];
      for (let i = 0; ; i++) { const k = innen.getObjectByName(art.name + i); if (!k) break; glieder.push(k); }
      if (!glieder.length) continue;
      const n = glieder.length, ruhe = [];
      for (let i = 0; i < n; i++) {
        // letztes Glied: gleiche Richtung und Länge wie das davor
        const v = i < n - 1 ? glieder[i + 1].position.clone() : glieder[Math.max(1, n - 1)].position.clone();
        const lang = v.length(), d = v.clone().divideScalar(lang);
        // Ruhe-Rahmen des Glieds: Laufrichtung d, quer x, Fläche z
        const x = new T.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), z = new T.Vector3().crossVectors(x, d);
        ruhe.push({ lang, d, inv: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, d, z)).invert() });
      }
      const reihe = () => Array.from({ length: n }, () => new T.Vector3());
      this.bahnen.push({ ...art, glieder, ruhe, n, traeger: glieder[0].parent, d: reihe(), v: reihe(), form: reihe(), p: [...reihe(), new T.Vector3()], wurzel: new T.Vector3(), alt: new T.Vector3(), tempo: new T.Vector3(), quer: new T.Vector3(1, 0, 0), seite: Math.sign(glieder[0].position.x) || 0, phase: nr * 1.7 });
    }
    this.koerper = koerper.map(k => ({ ...k, a: innen.getObjectByName(k.von), b: innen.getObjectByName(k.nach), A: new T.Vector3(), B: new T.Vector3(), N: new T.Vector3() })).filter(k => k.a && k.b);
    this.neu = true;
    for (const n of ['_q', '_qp']) this[n] = new T.Quaternion();
    this._m = new T.Matrix4();
    for (const n of ['_x', '_z', '_w', '_s', '_h', '_r', '_l', '_o', '_ziel']) this[n] = new T.Vector3();
  }

  // Nach einem Versetzen (zurück zum Start) hängt der Stoff sofort ruhig
  zuruecksetzen() { this.neu = true; }

  // je Bild, nachdem die Figur steht: boden = Höhe des Bodens unter der Figur (oder null)
  bild(dt, { boden = null } = {}) {
    if (!this.bahnen.length || dt <= 0) return;
    this.innen.updateWorldMatrix(true, true);
    const sk = this.innen.getWorldScale(this._s).y;
    for (const k of this.koerper) { k.A.setFromMatrixPosition(k.a.matrixWorld); k.B.setFromMatrixPosition(k.b.matrixWorld); if (k.scheibe) k.N.setFromMatrixColumn((k.halt || (k.halt = k.a.parent)).matrixWorld, 2).normalize().negate(); }
    for (const B of this.bahnen) { B.alt.copy(B.wurzel); B.wurzel.setFromMatrixPosition(B.glieder[0].matrixWorld); if (B.wurzel.distanceTo(B.alt) > 3 + 60 * dt) this.neu = true; }
    const n = klemm(Math.ceil(dt / TAKT), 1, HOECHSTENS), h = Math.min(dt, 0.1) / n; this.zeit += dt;
    const boe = 0.65 + 0.35 * Math.sin(this.zeit * 0.8) * Math.sin(this.zeit * 0.31 + 1);
    for (const B of this.bahnen) {
      const qt = B.traeger.getWorldQuaternion(this._qp); for (let i = 0; i < B.n; i++) B.form[i].copy(B.ruhe[i].d).applyQuaternion(qt);
      B.quer.set(1, 0, 0).applyQuaternion(qt);
      // Tempo am Ansatz, geglättet: das Auf und Ab der Schritte soll den Stoff nicht zerreißen
      if (this.neu) B.tempo.set(0, 0, 0); else B.tempo.lerp(this._w.subVectors(B.wurzel, B.alt).divideScalar(dt), 1 - Math.exp(-dt / 0.07));
      // Zielrichtung: Schwere nach unten, Fahrtwind mit dem Quadrat des Tempos
      const wind = this._w.copy(this.wind).multiplyScalar(boe).sub(B.tempo), v = wind.length(), zug = this._ziel.copy(wind).multiplyScalar(v / (B.halb * B.halb)); zug.y -= 1; zug.normalize();
      if (this.neu) for (let i = 0; i < B.n; i++) { B.d[i].copy(zug).lerp(B.form[i], B.steif[i] ?? 0).normalize(); B.v[i].set(0, 0, 0); }
      // zwei Achsen quer zum Zug: hoch (Wellenrichtung) und zur Seite
      const quer = this._l.copy(B.quer).addScaledVector(zug, -B.quer.dot(zug)); if (quer.lengthSq() < 0.05) quer.set(0, 1, 0).addScaledVector(zug, -zug.y); quer.normalize();
      const hoch = this._o.crossVectors(zug, quer), kraft = B.kraft = weich(1.5, 14, v), weite = B.welle[0] + (B.welle[1] - B.welle[0]) * kraft, tempo = WELLE.tempo * (0.35 + 0.65 * kraft) + Math.min(v, 24) * WELLE.jeMs;
      B.takt = (B.takt || 0);
      for (let s = 1; s <= n; s++) {
        B.takt += tempo * h;
        for (let i = 0; i < B.n; i++) {
          const t = i / (B.n - 1), w = B.takt - i * WELLE.lang - B.phase, st = weite * (0.2 + 0.8 * Math.min(1, t * 1.5)), fest = B.steif[i] ?? 0;
          const ziel = this._h.copy(zug).addScaledVector(hoch, Math.sin(w) * st).addScaledVector(quer, Math.sin(w * 0.57 + 0.8) * st * 0.4 + B.seite * 0.06);
          if (i) ziel.lerp(B.d[i - 1], B.folgen * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, kraft * 0.9 + 0.1))));
          ziel.normalize().lerp(B.form[i], fest * (1 - 0.35 * kraft * (1 - fest))).normalize();
          const f = B.feder[0] + (B.feder[1] - B.feder[0]) * t, d = B.d[i], g = B.v[i];
          if (fest >= 1) { d.copy(ziel); g.set(0, 0, 0); continue; }
          g.addScaledVector(this._x.subVectors(ziel, d), f * f * h).multiplyScalar(Math.exp(-2 * B.daempfung * f * h));
          d.addScaledVector(g, h).normalize(); g.addScaledVector(d, -g.dot(d));
        }
      }
      B.p[0].copy(B.wurzel);
      for (let i = 0; i < B.n; i++) {
        const L = B.ruhe[i].lang * sk, p = B.p[i + 1].copy(B.p[i]).addScaledVector(B.d[i], L);
        // Rumpf, Rad, Beine und Boden: hinausschieben, Richtung des Glieds übernimmt das (auch im nächsten Bild)
        let weg = false;
        if ((B.steif[i] ?? 0) < 1) for (const k of this.koerper) if (B.hindernis.includes(k.art)) weg = (k.scheibe ? this.scheibe(p, k, sk) : this.schieben(p, k, sk)) || weg;
        if (boden != null && p.y < boden + 0.03) { p.y = boden + 0.03; weg = true; }
        if (weg) { const d = B.d[i].subVectors(p, B.p[i]).normalize(); B.v[i].addScaledVector(d, -B.v[i].dot(d)).multiplyScalar(0.8); p.copy(B.p[i]).addScaledVector(d, L); }
      }
      this.knochen(B);
    }
    this.neu = false;
  }

  // Knochen nach den Gliedern drehen. Quer bleibt nah an der Querachse des Trägers, dazu eine sanfte Drehung entlang der Bahn.
  knochen(B) {
    const q = this._q, quer = this._r.copy(B.quer); B.traeger.getWorldQuaternion(this._qp);
    for (let i = 0; i < B.n; i++) {
      const d = B.d[i], t = i / (B.n - 1);
      const x = this._x.copy(quer).addScaledVector(d, -quer.dot(d)); if (x.lengthSq() < 1e-3) x.set(0, 0, 1).applyQuaternion(this._qp).addScaledVector(d, -x.dot(d)); x.normalize();
      quer.lerp(x, 0.6).normalize();
      const w = B.kraft * weich(0.05, 0.6, t) * B.dreh * (B.seite * 0.5 + 0.7 * Math.sin(B.takt * 0.62 - i * 0.5 - B.phase));
      const z = this._z.crossVectors(x, d), c = Math.cos(w), s = Math.sin(w);
      const xd = this._h.copy(x).multiplyScalar(c).addScaledVector(z, s); z.crossVectors(xd, d);
      q.setFromRotationMatrix(this._m.makeBasis(xd, d, z)).multiply(B.ruhe[i].inv);
      const k = B.glieder[i]; k.quaternion.copy(this._qp.invert()).multiply(q); this._qp.copy(q);
      k.updateMatrix(); k.matrixWorld.multiplyMatrices(k.parent.matrixWorld, k.matrix);
    }
  }

  // Punkt aus einem Körperteil herausschieben, true = berührt
  schieben(p, k, sk) {
    const dx = k.B.x - k.A.x, dy = k.B.y - k.A.y, dz = k.B.z - k.A.z;
    const t = klemm(((p.x - k.A.x) * dx + (p.y - k.A.y) * dy + (p.z - k.A.z) * dz) / Math.max(1e-6, dx * dx + dy * dy + dz * dz), 0, 1);
    const ex = p.x - k.A.x - dx * t, ey = p.y - k.A.y - dy * t, ez = p.z - k.A.z - dz * t, l = Math.hypot(ex, ey, ez), r = k.r * sk;
    if (l >= r || l < 1e-5) return false;
    const f = r / l - 1; p.x += ex * f; p.y += ey * f; p.z += ez * f; return true;
  }
  // Seilrad: flache Scheibe, der Stoff rutscht über ihre Rückseite
  scheibe(p, k, sk) {
    const e = this._z.subVectors(p, k.A), a = e.dot(k.N), rand = e.addScaledVector(k.N, -a).length(), dick = k.dick * sk;
    if (a >= dick || a < -0.16 * sk || rand > k.r * sk) return false;
    p.addScaledVector(k.N, dick - a); return true;
  }
}
// Hindernisse in Modellmetern: Rumpf, Seilrad, Oberschenkel, Unterschenkel
const KOERPER = [
  { art: 'rumpf', von: 'Neck', nach: 'Spine2', r: 0.150 },
  { art: 'rad', von: 'Rad', nach: 'Rad', r: 0.200, dick: 0.070, scheibe: true },
  { art: 'bein', von: 'UpperLegL', nach: 'LowerLegL', r: 0.128 }, { art: 'bein', von: 'UpperLegR', nach: 'LowerLegR', r: 0.128 },
  { art: 'bein', von: 'LowerLegL', nach: 'FootL', r: 0.100 }, { art: 'bein', von: 'LowerLegR', nach: 'FootR', r: 0.100 },
];
