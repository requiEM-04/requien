// Der lange Schal der Figur: zwei Stoffbahnen, die der Bewegung nachlaufen (Fahrtwind im Lauf, Schwung am Seil, ruhiges Hängen im Stand).
// Regie-Blatt:
// - Der eine Moment: im schnellen Lauf steht der Schal waagrecht hinter der Figur und schlägt ruhige, große Wellen; beim
//   Stehenbleiben sinkt er in einem Bogen zurück an den Rücken. So liest man Tempo und Richtung noch aus 30 m.
// - Rechnung: jede Bahn ist eine Reihe von Richtungen, eine je Glied. Die Zielrichtung kommt aus Schwere und Fahrtwind, jedes
//   Glied strebt gefedert dorthin und folgt dabei dem Glied davor. Dadurch läuft jede Bewegung von der Schulter zur Spitze durch,
//   und die Bahn kann nie knicken, sich dehnen oder verknoten.
// - Rumpf, Beine und Boden schieben die Bahn weg. Danach drehen sich die Knochen TuchA0…, TuchB0… nach den Richtungen.
import * as T from 'drei';

const klemm = (x, a, b) => Math.max(a, Math.min(b, x)), weich = (a, b, x) => { x = klemm((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const TAKT = 1 / 120, HOECHSTENS = 8;        // feste Rechenschritte, höchstens so viele je Bild
const HALB = 4.6;                            // m/s Fahrtwind, bei dem der Schal 45° hinter der Figur steht
const FEDER = [17, 8.5], DAEMPFUNG = 0.62;   // Eigenfrequenz an der Schulter und an der Spitze (rad/s), Dämpfung (1 = kein Überschwingen)
const FOLGEN = 0.62;                         // so stark folgt ein Glied dem Glied davor
const WELLE = { ruhe: 0.05, lauf: 1.05, tempo: 5.5, jeMs: 0.52, lang: 0.72 };   // Ausschlag (rad) in Ruhe / bei vollem Tempo, Takt, Versatz je Glied
const DREH = 0.62;                           // die Bahn dreht sich entlang ihrer Länge, so sieht man von jeder Seite Fläche

export class Tuch {
  // innen: Wurzel des Modells; koerper: [{ von, nach, r }] Knochennamen und Radius (Modellmeter) als Hindernis
  constructor(innen, { bahnen = ['A', 'B'], koerper = KOERPER } = {}) {
    this.innen = innen;
    this.wind = new T.Vector3(0.9, 0, 0.5);  // sanfter Nachtwind (m/s), von außen setzbar
    this.zeit = 7; this.takt = 0;
    this.bahnen = [];
    for (const b of bahnen) {
      const glieder = [];
      for (let i = 0; ; i++) { const k = innen.getObjectByName('Tuch' + b + i); if (!k) break; glieder.push(k); }
      if (!glieder.length) continue;
      const n = glieder.length, ruhe = [];
      for (let i = 0; i < n; i++) {
        const v = i < n - 1 ? glieder[i + 1].position.clone() : new T.Vector3(0, -glieder[Math.max(1, n - 1)].position.length(), 0);
        const lang = v.length(), d = v.clone().divideScalar(lang);
        // Ruhe-Rahmen des Glieds: Laufrichtung d, quer x, Fläche z
        const x = new T.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), z = new T.Vector3().crossVectors(x, d);
        ruhe.push({ lang, inv: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, d, z)).invert() });
      }
      const reihe = () => Array.from({ length: n }, () => new T.Vector3());
      this.bahnen.push({ glieder, ruhe, n, d: reihe(), v: reihe(), p: [...reihe(), new T.Vector3()], wurzel: new T.Vector3(), alt: new T.Vector3(), seite: glieder[0].position.x >= 0 ? 1 : -1, phase: b === 'A' ? 0 : 1.9 });
    }
    this.koerper = koerper.map(k => ({ a: innen.getObjectByName(k.von), b: innen.getObjectByName(k.nach), r: k.r, A: new T.Vector3(), B: new T.Vector3() })).filter(k => k.a && k.b);
    this.tempo = new T.Vector3(); this.neu = true;
    for (const n of ['_q', '_qp']) this[n] = new T.Quaternion();
    this._m = new T.Matrix4();
    for (const n of ['_d', '_x', '_z', '_w', '_s', '_h', '_r', '_l', '_o', '_seite', '_hinten', '_ziel']) this[n] = new T.Vector3();
  }

  // Nach einem Versetzen (zurück zum Start) hängt der Schal sofort ruhig
  zuruecksetzen() { this.neu = true; }

  // je Bild, nachdem die Figur steht: boden = Höhe des Bodens unter der Figur (oder null)
  bild(dt, { boden = null } = {}) {
    if (!this.bahnen.length || dt <= 0) return;
    this.innen.updateWorldMatrix(true, true);
    const sk = this.innen.getWorldScale(this._s).y, brust = this.bahnen[0].glieder[0].parent;
    const seite = this._seite.setFromMatrixColumn(brust.matrixWorld, 0).normalize(), hinten = this._hinten.setFromMatrixColumn(brust.matrixWorld, 2).normalize().negate();
    for (const k of this.koerper) { k.A.setFromMatrixPosition(k.a.matrixWorld); k.B.setFromMatrixPosition(k.b.matrixWorld); }
    for (const B of this.bahnen) {
      B.alt.copy(B.wurzel); B.wurzel.setFromMatrixPosition(B.glieder[0].matrixWorld);
      if (B.wurzel.distanceTo(B.alt) > 3 + 60 * dt) this.neu = true;
    }
    // Tempo der Schulter, geglättet: das Auf und Ab der Schritte soll den Schal nicht zerreißen
    const B0 = this.bahnen[0];
    if (this.neu) this.tempo.set(0, 0, 0);
    else this.tempo.lerp(this._w.subVectors(B0.wurzel, B0.alt).divideScalar(dt), 1 - Math.exp(-dt / 0.07));
    if (this.neu) for (const B of this.bahnen) for (let i = 0; i < B.n; i++) { B.d[i].set(0, -1, 0).addScaledVector(hinten, 0.12).normalize(); B.v[i].set(0, 0, 0); }
    this.neu = false;
    // Zielrichtung: Schwere nach unten, Fahrtwind mit dem Quadrat des Tempos
    const boe = 0.65 + 0.35 * Math.sin(this.zeit * 0.8) * Math.sin(this.zeit * 0.31 + 1);
    const wind = this._w.copy(this.wind).multiplyScalar(boe).sub(this.tempo), v = wind.length();
    const zug = this._ziel.copy(wind).multiplyScalar(v / (HALB * HALB)); zug.y -= 1;
    // im Stand liegt der Schal am Rücken und fällt nicht quer über die Schulter
    zug.addScaledVector(hinten, 0.10 * (1 - weich(1, 6, v))).normalize();
    // zwei Achsen quer zum Zug: hoch (Wellenrichtung) und zur Seite
    const quer = this._l.copy(seite).addScaledVector(zug, -seite.dot(zug)); if (quer.lengthSq() < 0.05) quer.copy(hinten).addScaledVector(zug, -hinten.dot(zug)); quer.normalize();
    const hoch = this._o.crossVectors(zug, quer);
    const kraft = weich(1.5, 12, v), weite = WELLE.ruhe + (WELLE.lauf - WELLE.ruhe) * kraft;
    const n = klemm(Math.ceil(dt / TAKT), 1, HOECHSTENS), h = Math.min(dt, 0.1) / n;
    for (let s = 1; s <= n; s++) {
      this.zeit += h; this.takt += (WELLE.tempo * (0.35 + 0.65 * kraft) + Math.min(v, 24) * WELLE.jeMs) * h;
      for (const B of this.bahnen) {
        for (let i = 0; i < B.n; i++) {
          const t = i / (B.n - 1), w = this.takt - i * WELLE.lang - B.phase, st = weite * (0.25 + 0.75 * Math.min(1, t * 1.6));
          const ziel = this._h.copy(zug).addScaledVector(hoch, Math.sin(w) * st).addScaledVector(quer, Math.sin(w * 0.57 + 0.8) * st * 0.5 + B.seite * 0.05);
          if (i) ziel.lerp(B.d[i - 1], FOLGEN * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, kraft * 0.9 + 0.1))));
          ziel.normalize();
          const f = FEDER[0] + (FEDER[1] - FEDER[0]) * t, d = B.d[i], g = B.v[i];
          g.addScaledVector(this._x.subVectors(ziel, d), f * f * h).multiplyScalar(Math.exp(-2 * DAEMPFUNG * f * h));
          d.addScaledVector(g, h).normalize(); g.addScaledVector(d, -g.dot(d));
        }
      }
    }
    for (const B of this.bahnen) {
      B.p[0].copy(B.wurzel);
      for (let i = 0; i < B.n; i++) {
        const L = B.ruhe[i].lang * sk, p = B.p[i + 1].copy(B.p[i]).addScaledVector(B.d[i], L);
        // Rumpf, Beine und Boden: hinausschieben, Richtung des Glieds übernimmt das (auch im nächsten Bild)
        let weg = false;
        for (const k of this.koerper) weg = this.schieben(p, k, sk) || weg;
        if (boden != null && p.y < boden + 0.03) { p.y = boden + 0.03; weg = true; }
        if (weg) { const d = B.d[i].subVectors(p, B.p[i]).normalize(); B.v[i].addScaledVector(d, -B.v[i].dot(d)).multiplyScalar(0.8); p.copy(B.p[i]).addScaledVector(d, L); }
      }
    }
    this.knochen(brust, seite, hinten, kraft);
  }

  // Knochen nach den Gliedern drehen. Quer bleibt nah an der Schulterlinie, dazu eine sanfte Drehung entlang der Bahn.
  knochen(brust, seite, hinten, kraft) {
    for (const B of this.bahnen) {
      const q = this._q, quer = this._r.copy(seite); brust.getWorldQuaternion(this._qp);
      for (let i = 0; i < B.n; i++) {
        const d = B.d[i], t = i / (B.n - 1);
        const x = this._x.copy(quer).addScaledVector(d, -quer.dot(d)); if (x.lengthSq() < 1e-3) x.copy(hinten).addScaledVector(d, -hinten.dot(d)); x.normalize();
        quer.lerp(x, 0.6).normalize();
        const w = kraft * weich(0.05, 0.6, t) * DREH * (B.seite * 0.75 + 0.55 * Math.sin(this.takt * 0.62 - i * 0.5 - B.phase));
        const z = this._z.crossVectors(x, d), c = Math.cos(w), s = Math.sin(w);
        const xd = this._h.copy(x).multiplyScalar(c).addScaledVector(z, s); z.crossVectors(xd, d);
        q.setFromRotationMatrix(this._m.makeBasis(xd, d, z)).multiply(B.ruhe[i].inv);
        const k = B.glieder[i]; k.quaternion.copy(this._qp.invert()).multiply(q); this._qp.copy(q);
        k.updateMatrix(); k.matrixWorld.multiplyMatrices(k.parent.matrixWorld, k.matrix);
      }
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
}
// Hindernisse in Modellmetern: Rumpf, Becken mit Seiltrommel, Oberschenkel, Unterschenkel
const KOERPER = [
  { von: 'Neck', nach: 'Spine2', r: 0.165 }, { von: 'Spine2', nach: 'Body', r: 0.185 },
  { von: 'UpperLegL', nach: 'LowerLegL', r: 0.120 }, { von: 'UpperLegR', nach: 'LowerLegR', r: 0.120 },
  { von: 'LowerLegL', nach: 'FootL', r: 0.090 }, { von: 'LowerLegR', nach: 'FootR', r: 0.090 },
];
