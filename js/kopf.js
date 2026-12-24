// Der Kopf der Figur: Blick, Kopfhaltung, Augen und die Haare im Wind (figur.js ruft bild() je Bild nach der Körperhaltung auf).
// Regie-Blatt:
// - Der eine Moment: vor einer Kurve dreht sich zuerst der Blick, dann der Kopf, dann erst der Körper.
// - Der Kopf bleibt ruhig in der Welt: kippt der Körper am Seil, an der Wand oder auf der Schiene, gleicht der Hals aus
//   (halten 0 … 1), aber nie über die Grenzen eines Halses hinaus.
// - Wohin er schaut: am Boden mit der Kamera, bei Tempo nach vorn, im Fall auf den Landepunkt, beim Seilwurf kurz zum Anker,
//   danach in Flugrichtung, im Wandlauf leicht von der Wand weg.
// - Augen: die Iris eilt dem Kopf voraus, gelegentliches Blinzeln, bei hohem Tempo leicht zugekniffen.
// - Haare: fünf Büschel mit je einer Feder, der Fahrtwind hebt sie an; sie drücken nie in die Haut.
import * as T from 'drei';

const klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const weich = (x, a, b) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const winkel = a => Math.atan2(Math.sin(a), Math.cos(a));
const GRENZE = { gier: 1.15, hoch: 0.72, tief: 0.62, seite: 0.42 };   // rad: so weit dreht ein Hals gegen die Brust
const HALS = 0.45;                                                     // Anteil des Halses an der Kopfdrehung
const KAMERA_RUHE = 0.108;                                             // Die Spielkamera schaut leicht von oben: das zählt nicht als Blick nach unten
// Büschel: Achse, die es von der Haut abhebt, Achse für seitliches Wiegen, Anteil Fahrtwind / Aufwind, Eigenfrequenz (rad/s)
const HAARE = [
  ['HaarV', [-1, 0, 0], [0, 0, 1], 0.20, 0.46, 13], ['HaarL', [0, 0, 1], [1, 0, 0], 0.20, 0.50, 15], ['HaarR', [0, 0, -1], [1, 0, 0], 0.20, 0.50, 15.7],
  ['HaarO', [1, 0, 0], [0, 0, 1], 0.26, 0.42, 12], ['HaarH', [1, 0, 0], [0, 0, 1], 0.36, 0.55, 11],
];
// kritisch gedämpfte Feder: bei jeder Bildrate gleich, ohne Überschwingen
const feder = (s, k, ziel, w, dt) => { const v = k + 'V', f = Math.exp(-w * dt), d = s[k] - ziel, t = ((s[v] || 0) + w * d) * dt; s[v] = ((s[v] || 0) - w * t) * f; s[k] = ziel + (d + t) * f; };

export class Kopf {
  constructor(innen, huelle) {
    const k = n => innen.getObjectByName(n);
    this.huelle = huelle; this.hals = k('Neck'); this.haupt = k('Head'); this.brust = this.hals.parent;
    this.s = { gier: 0, nick: 0, halten: 0, w: 0, seite: 0, ix: 0, iy: 0 };
    this.gierAlt = null; this.dreh = 0; this.seilT = 9;
    this.augen = ['AugeL', 'AugeR'].map(k).filter(Boolean); this.iris = ['IrisL', 'IrisR'].map(k).filter(Boolean).map(o => ({ o, x: o.position.x, y: o.position.y }));
    this.blinzelBei = 2.5; this.blinzelT = 9; this.zu = 0;
    this.haare = HAARE.map(([n, heb, wieg, lauf, auf, w], i) => ({ o: k(n), heb: new T.Vector3(...heb), wieg: new T.Vector3(...wieg), lauf, auf, w, a: 0, av: 0, b: 0, bv: 0, ph: i * 1.7 })).filter(h => h.o);
    this.ort = new T.Vector3(); this.ortAlt = new T.Vector3(); this.tempo = new T.Vector3(); this.neu = true; this.zeit = 0;
    for (const n of ['_q', '_f', '_b', '_z', '_r', '_h']) this[n] = new T.Quaternion();
    this._v = new T.Vector3(); this._l = new T.Vector3(); this._e = new T.Euler(0, 0, 0, 'YXZ');
  }
  zuruecksetzen() { this.neu = true; this.gierAlt = null; this.dreh = 0; for (const h of this.haare) h.a = h.av = h.b = h.bv = 0; }

  // schau: { gier, nick } Blick der Kamera relativ zur Figur; v, vy: Tempo (m/s, Figurmaß 1); wand: 'R' | 'L'; haken: Ankerpunkt
  bild(dt, { schau = null, zustand = 'boden', einmal = null, v = 0, vy = 0, haken = null, wand = null, delle = 0, schlag = 0 } = {}) {
    this.zeit += dt;
    const S = this.s, H = this.huelle, gierH = H.rotation.y, w = this.gierAlt == null ? 0 : winkel(gierH - this.gierAlt) / dt; this.gierAlt = gierH;
    this.dreh += (klemm(w, -7, 7) - this.dreh) * (1 - Math.exp(-dt * 10));
    this.seilT = haken ? this.seilT + dt : 0;

    // ---- Wohin? ----
    const g0 = schau ? winkel(schau.gier) : 0, hinten = 1 - weich(Math.abs(g0), 1.75, 2.5), kg = klemm(g0, -1.15, 1.15) * hinten, kn = schau ? klemm(schau.nick - KAMERA_RUHE, -0.45, 0.42) * hinten : 0;
    const vor = weich(v, 5, 15), kurve = klemm(this.dreh * 0.15, -0.5, 0.5);
    let gier = kg, nick = kn, halten = 0, an = 1;
    if (zustand === 'boden') {
      if (einmal && !/^(landung|bremsen)$/.test(einmal.art)) an = einmal.art === 'umschau' ? 0 : 0.25;
      gier = kg * (1 - 0.45 * vor) + kurve; nick = kn * (1 - 0.5 * vor) + delle * 0.9;
    } else if (zustand === 'luft') {
      const faellt = weich(-vy, 3, 17); gier = kg * 0.7 + kurve; nick = kn * 0.6 + faellt * 0.30 - weich(vy, 4, 12) * 0.05; halten = einmal ? 0 : 0.25;
    } else if (zustand === 'seil') {
      const flug = Math.atan2(vy, Math.max(3, v)); gier = kg * 0.5 + kurve; nick = klemm(-flug * 0.45, -0.42, 0.36) - 0.04; halten = 0.72;
      if (haken && this.seilT < 0.55) {     // Wurf: kurzer Blick zum Anker
        const d = this._v.copy(haken).sub(H.position), u = (1 - weich(this.seilT, 0.22, 0.55)) * 0.75, wg = winkel(Math.atan2(d.x, d.z) - gierH);
        gier += (klemm(wg, -0.9, 0.9) - gier) * u; nick += (klemm(-Math.atan2(d.y - 1.5, Math.hypot(d.x, d.z)), -0.62, 0.2) - nick) * u;
      }
    } else if (zustand === 'wand') { gier = kg * 0.35 + (wand === 'R' ? 0.12 : -0.12); nick = kn * 0.4 - klemm(vy * 0.02, -0.12, 0.12); halten = 0.55; }
    else if (zustand === 'schiene') { gier = kg * 0.5 + kurve; nick = kn * 0.4 + klemm(-Math.atan2(vy, Math.max(3, v)) * 0.55, -0.35, 0.35) + 0.06; halten = 0.6; }
    else if (zustand === 'slide') { gier = kg * 0.4; nick = kn * 0.3; halten = 0.3; }
    else an = 0;                             // Kante: die Bewegung führt den Kopf
    if (!schau && zustand === 'boden' && !einmal && v < 0.3) nick = 0;
    const eile = zustand === 'boden' && v < 1 ? 7.5 : 11;
    feder(S, 'gier', gier, eile, dt); feder(S, 'nick', nick, eile, dt); feder(S, 'halten', halten, 8, dt); feder(S, 'w', an, 9, dt);
    if (this.neu) { S.gier = gier; S.nick = nick; S.halten = halten; S.w = an; S.gierV = S.nickV = S.haltenV = S.wV = 0; }

    // ---- Hals und Kopf stellen ----
    if (S.w > 0.01) {
      this.haupt.updateWorldMatrix(true, false);
      const fig = H.getWorldQuaternion(this._f).invert(), brust = this.brust.getWorldQuaternion(this._b).premultiply(fig), kopf = this.haupt.getWorldQuaternion(this._h).premultiply(fig);
      const dreh = this._q.setFromEuler(this._e.set(S.nick, S.gier, 0)), ziel = this._z.copy(dreh).multiply(kopf);      // Blick auf die Bewegung drauf …
      ziel.slerp(dreh, S.halten);                                                                                    // … oder in der Welt gehalten
      kopf.slerp(ziel, klemm(S.w));
      const rel = brust.invert().multiply(kopf), e = this._e.setFromQuaternion(rel, 'YXZ');
      const sanft = (x, a, b) => { const m = x < 0 ? -a : b, t = Math.abs(x) / m; return t < 0.7 ? x : Math.sign(x) * m * (0.7 + 0.3 * Math.tanh((t - 0.7) / 0.3)); };
      e.set(sanft(e.x, -GRENZE.hoch, GRENZE.tief), sanft(e.y, -GRENZE.gier, GRENZE.gier), sanft(e.z, -GRENZE.seite, GRENZE.seite)); rel.setFromEuler(e);
      this.hals.quaternion.identity().slerp(rel, HALS); this.haupt.quaternion.copy(this._r.copy(this.hals.quaternion).invert()).multiply(rel);
      this.hals.updateMatrixWorld(true);
    } else this.haupt.updateWorldMatrix(true, false);
    this.augenBild(dt, { gier, nick, v, schlag }); this.haareBild(dt);
    this.neu = false;
  }

  augenBild(dt, { gier, nick, v, schlag }) {
    const S = this.s; if (!this.augen.length) return;
    // Iris eilt voraus: der Rest, den der Kopf noch dreht, dazu ab und zu ein kleiner Sprung zur Seite
    const rx = klemm((gier - S.gier) * 0.006, -0.0021, 0.0021), ry = klemm(-(nick - S.nick) * 0.005, -0.0014, 0.0014);
    S.ix += (rx - S.ix) * (1 - Math.exp(-dt * 26)); S.iy += (ry - S.iy) * (1 - Math.exp(-dt * 26));
    if (v < 1) { this.sprungT = (this.sprungT ?? 1) - dt; if (this.sprungT < 0) { this.sprungT = 0.7 + Math.random() * 2.2; this.sprungX = Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * 0.0026; } } else this.sprungX = 0;
    this.spX = (this.spX || 0) + ((this.sprungX || 0) - (this.spX || 0)) * (1 - Math.exp(-dt * 40));
    for (const i of this.iris) i.o.position.set(i.x + S.ix + this.spX, i.y + S.iy, i.o.position.z);
    // Blinzeln: alle paar Sekunden, beim schnellen Kopfdrehen und beim harten Aufkommen
    this.blinzelBei -= dt; this.blinzelT += dt;
    if (this.blinzelT > 0.35 && (this.blinzelBei < 0 || Math.abs(S.gierV || 0) > 5 || schlag > 15)) { this.blinzelT = 0; this.blinzelBei = Math.random() < 0.15 ? 0.3 : 2.2 + Math.random() * 3.6; }
    const t = this.blinzelT, zu = t < 0.06 ? t / 0.06 : t < 0.09 ? 1 : Math.max(0, 1 - (t - 0.09) / 0.10), offen = 1 - 0.20 * weich(v, 13, 24);
    for (const a of this.augen) a.scale.y = offen * (1 - 0.93 * zu);
  }

  haareBild(dt) {
    if (!this.haare.length) return;
    const p = this.ort.setFromMatrixPosition(this.haupt.matrixWorld), v = this._v; if (this.neu || p.distanceTo(this.ortAlt) > 3 + 60 * dt) { this.ortAlt.copy(p); this.tempo.set(0, 0, 0); }
    v.subVectors(p, this.ortAlt).divideScalar(dt); this.ortAlt.copy(p); this.tempo.lerp(v, 1 - Math.exp(-dt * 14));
    // Fahrtwind im Rahmen des Kopfs: z > 0 = der Kopf bewegt sich nach vorn, y < 0 = er fällt (Aufwind)
    const l = this._l.copy(this.tempo).applyQuaternion(this.haupt.getWorldQuaternion(this._q).invert()), s = this.tempo.length(), stark = s / (s + 8), n = s > 1e-3 ? 1 / s : 0;
    const lauf = Math.abs(l.z) * n * stark, auf = klemm(-l.y * n, -0.35, 1) * stark, quer = klemm(l.x * n, -1, 1) * stark;
    const k = Math.max(1, Math.ceil(dt / 0.012)), h = dt / k;
    for (const b of this.haare) {
      const t = this.zeit, flatter = (Math.sin(t * 17 + b.ph) + 0.6 * Math.sin(t * 27.3 + b.ph * 2.1)) * 0.075 * stark + Math.sin(t * 1.9 + b.ph) * 0.018;
      const za = klemm(b.lauf * lauf + b.auf * auf + flatter, -0.03, 0.62), zb = klemm(-quer * 0.35 + (Math.sin(t * 13 + b.ph * 3) * 0.06 * stark), -0.35, 0.35);
      for (let i = 0; i < k; i++) { b.av += ((za - b.a) * b.w * b.w - 0.75 * b.w * b.av) * h; b.a += b.av * h; b.bv += ((zb - b.b) * b.w * b.w - 0.75 * b.w * b.bv) * h; b.b += b.bv * h; }
      if (b.a < -0.04) { b.a = -0.04; b.av = Math.max(0, b.av); }
      b.o.quaternion.setFromAxisAngle(b.heb, b.a).multiply(this._r.setFromAxisAngle(b.wieg, b.b));
    }
  }
}
