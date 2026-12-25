// Ein Requiem im Kampf: Körper zum Festhalten und Anstoßen, Verhalten, Angriffe. Modell und Bewegungen kommen aus riese.js.
// Grundsätze: jeder Angriff kündigt sich an (Ausholen, Knarren, Blick), der Arm geht wirklich dorthin, wo die Figur ist, und
// nach jedem Angriff bleibt eine Lücke. Der Riese dreht langsam: wer um ihn herumfliegt, kommt an den Nacken.
// Fallen beide Knie, kniet er und der Nacken liegt offen. Je mehr Kerben im Nacken, desto wütender wird er.
import * as T from 'drei';

// Körper als Kapseln: von Knochen, bis Knochen, Radius (m bei 26 m Größe)
const KOERPER = [['Becken', 'Brust', 4.1], ['Brust', 'Hals', 3.9], ['Hals', 'Kopf', 2.2]];
for (const s of ['L', 'R']) KOERPER.push(['Oberschenkel_' + s, 'Unterschenkel_' + s, 2.0], ['Unterschenkel_' + s, 'Fuss_' + s, 1.55], ['Fuss_' + s, 'Zehen_' + s, 1.3], ['Oberarm_' + s, 'Unterarm_' + s, 1.5], ['Unterarm_' + s, 'Hand_' + s, 1.35], ['Hand_' + s, 'Finger_' + s, 1.3]);
const winkel = a => Math.atan2(Math.sin(a), Math.cos(a)), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _d = new T.Vector3(), _e = new T.Vector3(), _f = new T.Vector3();

export class Gegner {
  // k: Kampf (Figur, Töne, Effekte), o: { mass, wut, kerben, ort, blick }
  constructor(k, modell, { mass = 1, kerben = 3, ort = new T.Vector3(), blick = 0, tempo = 1, pause = [0.5, 1.2], raum = 34, angriffe = null } = {}) {
    Object.assign(this, { k, M: modell, mass, kerbenVoll: kerben, ort: ort.clone(), blick0: blick, tempo0: tempo, pause, raum, angriffe });
    this.kapseln = KOERPER.filter(([a, b]) => modell.k(a) && modell.k(b)).map(([a, b, r]) => ({ n: a, k: modell.k(a), z: modell.k(b), a: new T.Vector3(), b: new T.Vector3(), r: r * mass }));
    this.p = modell.gruppe.position; this.handV = new T.Vector3(); this.neu(false);
  }
  neu(wach) {
    this.kerben = 0; this.lebt = true; this.zustand = wach ? 'ruhe' : 'schlaf'; this.p.copy(this.ort); this.gier = this.blick0; this.kalt = 1.6; this.angriff = null; this.gegriffen = false; this.t = 0; this.v = 0; this.zuletzt = ''; this.wachT = 0; this.knieT = 0;
    this.M.gruppe.rotation.y = this.gier; this.M.zielArm('L', this.p, 0); this.M.zielArm('R', this.p, 0); this.armW = 0;
    for (const n of ['Nacken', 'Knie_L', 'Knie_R']) this.M.zone(n).setzen(wach ? 'an' : 'aus'); this.M.spiele(wach ? 'Stehen' : 'Schlafen', { blende: 0 }); this.clip = wach ? 'Stehen' : 'Schlafen'; this.schritt(0);
  }
  get wut() { return this.kerben / this.kerbenVoll; }
  get kniet() { return this.zustand === 'taumel'; }
  zeige(name, o = {}) { if (this.clip === name && !o.neu) return; this.clip = name; this.clipT = 0; this.clipTempo = o.tempo || 1; this.M.spiele(name, { blende: 0.25, ...o }); }
  zone(n) { return this.M.zone(n); }

  // ---------- Körper ----------
  lage() { for (const c of this.kapseln) { c.a.setFromMatrixPosition(c.k.matrixWorld); c.b.setFromMatrixPosition(c.z.matrixWorld); } }
  // Strahl gegen alle Kapseln: nächster Treffer { t, knoten }
  strahl(o, r, max) {
    let best = null;
    for (const c of this.kapseln) {
      const ba = _a.subVectors(c.b, c.a), oa = _b.subVectors(o, c.a), bb = ba.dot(ba), bd = ba.dot(r), bo = ba.dot(oa), ro = r.dot(oa), oo = oa.dot(oa), A = bb - bd * bd, B = bb * ro - bo * bd, C = bb * oo - bo * bo - c.r * c.r * bb, H = B * B - A * C;
      let t = -1; if (H >= 0 && A > 1e-6) { const s = (-B - Math.sqrt(H)) / A, y = bo + s * bd; if (y > 0 && y < bb) t = s; else { const q = y <= 0 ? oa : _c.subVectors(o, c.b), b2 = r.dot(q), h2 = b2 * b2 - (q.dot(q) - c.r * c.r); if (h2 > 0) t = -b2 - Math.sqrt(h2); } }
      if (t > 0.05 && t < max) { max = t; best = { t, knoten: c.k }; }
    }
    return best;
  }
  // Abstand eines Punkts zur Oberfläche der nächsten Kapsel, Richtung nach außen in n
  naehe(p, n, nur = null) {
    let d0 = 1e9; for (const c of this.kapseln) { if (nur && !nur(c)) continue; const ba = _a.subVectors(c.b, c.a), u = klemm(_b.subVectors(p, c.a).dot(ba) / Math.max(1e-6, ba.dot(ba))), q = _c.copy(c.a).addScaledVector(ba, u), w = _b.subVectors(p, q), l = w.length(), d = l - c.r; if (d < d0) { d0 = d; n.copy(w).divideScalar(Math.max(0.01, l)); } }
    return d0;
  }

  // ---------- je Schritt ----------
  schritt(dt) {
    this.t += dt; this.clipT = (this.clipT || 0) + dt * (this.clipTempo || 1);
    if (dt && this.lebt && this.zustand !== 'schlaf') this.denken(dt);
    this.M.gruppe.rotation.y = this.gier; this.M.bild(dt); this.lage();
    if (dt) this.tritte();
  }
  tritte() {
    const c = this.M.daten(this.clip); if (!c?.tritte) return; const t = c.schleife ? this.clipT % c.dauer : this.clipT, war = this.trittT ?? 0; if (this.trittClip !== this.clip) { this.trittClip = this.clip; this.trittT = 0; return; }
    for (const s of c.tritte) if (t >= s && (war < s || war > t)) this.k.beben(this.fuss(this.clip === 'Drehen_L' ? 'L' : s > c.dauer / 2 ? 'R' : 'L', _d), this.clip === 'Gehen' || this.clip.startsWith('Drehen') ? 0.5 : 1);
    this.trittT = t;
  }
  fuss(s, z) { this.M.punkt('Fuss_' + s, z); z.y = 0; return z; }

  denken(dt) {
    const f = this.k.brust, dx = f.x - this.p.x, dz = f.z - this.p.z, d = Math.hypot(dx, dz) / this.mass, w = winkel(Math.atan2(dx, dz) - this.gier), h = f.y / this.mass, wild = 1 + 0.28 * this.wut;
    if (this.zustand !== 'taumel') this.M.zielBlick(f); else this.M.zielBlick(null);
    this.M.arbeitet = !!this.angriff;
    if (this.knieT > 0 && (this.knieT -= dt) <= 0) for (const n of ['Knie_L', 'Knie_R']) if (this.zone(n).zustand === 'aus') this.zone(n).setzen('an');
    if (this.zustand === 'fest') { this.arm(dt, 0); return; }                 // Szene oder einzelner Clip führt
    if (this.zustand === 'taumel') { this.arm(dt, 0); this.taumelT -= dt; if (this.taumelT <= 0) this.aufstehen(); return; }
    if (this.angriff) { this.angreifen(dt, f, w); return; }
    this.arm(dt, 0); this.kalt -= dt * wild;
    // Drehen: träge, damit man ihn umfliegen kann. Weit weg: ein paar Schritte hinterher
    const rate = 0.74 * wild * this.tempo0; let geht = false;
    if (Math.abs(w) > 0.5 || (this.dreht && Math.abs(w) > 0.12)) { this.dreht = true; this.gier += Math.sign(w) * Math.min(Math.abs(w), rate * dt); this.zeige(w > 0 ? 'Drehen_L' : 'Drehen_R', { tempo: wild, neu: this.clipT > (this.M.daten('Drehen_L')?.dauer || 2) }); }
    else { this.dreht = false; if (d > 23 || (d > 15 && this.clip === 'Gehen')) { geht = true; this.gier += w * Math.min(1, dt * 0.8); } }
    const c = this.M.daten('Gehen'), v = geht ? (c?.tempo || 4) * 1.35 * wild : 0; this.v += (v - this.v) * Math.min(1, dt * 2.4);
    if (geht) this.zeige('Gehen', { tempo: 1.35 * wild, blende: 0.4 }); else if (!this.dreht) this.zeige('Stehen', { blende: 0.45 });
    if (this.v > 0.05) { this.p.x += Math.sin(this.gier) * this.v * dt * this.mass; this.p.z += Math.cos(this.gier) * this.v * dt * this.mass; }
    // nicht durch die Bäume, nicht aus der Lichtung
    for (const b of this.k.staemme) { const x = this.p.x - b.x, z = this.p.z - b.z, l = Math.hypot(x, z), m = b.r + 6.5 * this.mass; if (l < m && l > 0.1) { this.p.x += x / l * (m - l); this.p.z += z / l * (m - l); } }
    { const x = this.p.x - this.ort.x, z = this.p.z - this.ort.z, l = Math.hypot(x, z); if (l > this.raum) { this.p.x = this.ort.x + x / l * this.raum; this.p.z = this.ort.z + z / l * this.raum; } }
    if (this.kalt <= 0 && this.k.angreifbar) this.waehlen(d, w, h);
  }
  // Angriff nach der Lage der Figur; nie zweimal derselbe hintereinander, wenn etwas anderes passt
  waehlen(d, w, h) {
    const L = [], a = Math.abs(w), s = w > 0 ? 'L' : 'R', dazu = (n, g, o = {}) => { if (!this.angriffe || this.angriffe.includes(n)) L.push([n, g * (this.zuletzt === n ? 0.25 : 1), o]); };
    if (h < 6 && d < 24 && a < 1.3) dazu('Schlag_Boden', 3, { art: 'boden' });
    if (h < 7 && d < 11) dazu('Stampfen', 2.5, { art: 'fuss' });
    if (h > 4 && h < 34 && d < 25 && a < 2.5) dazu('Wischen_' + s, 3, { art: 'hand', s });
    if (h > 5 && h < 32 && d > 4 && d < 23 && a < 1.3) dazu('Greifen_R', 2.6, { art: 'griff', s: 'R' });
    if (h > 13 && d < 15 && a > 1.9 && this.zone('Nacken').zustand === 'an') dazu('Nacken_Schutz', 2.2 + this.kerben, { art: 'schutz' });
    if (!L.length) { this.kalt = 0.15; return; }
    let r = Math.random() * L.reduce((q, x) => q + x[1], 0), i = 0; while (i < L.length - 1 && (r -= L[i][1]) > 0) i++;
    this.beginnen(L[i][0], L[i][2]);
  }
  beginnen(name, o) {
    const c = this.M.daten(name); if (!c) return; const tempo = (1 + 0.18 * this.wut) * this.tempo0;
    this.angriff = { name, c, tempo, ...o, t: 0, von: (c.treffer?.[0] ?? c.dauer * 0.45), bis: (c.treffer?.[1] ?? c.dauer * 0.6), getroffen: false, ziel: this.k.brust.clone() }; this.zuletzt = name; this.v = 0;
    this.zeige(name, { tempo, blende: 0.22, neu: true }); this.handDa = false;
    if (o.art !== 'schutz') { this.k.ton.knarren(this.angriff.von / tempo, 1 / Math.sqrt(this.mass)); this.k.warnen(this, this.angriff); } else this.k.ton.knarren(0.4, 1.3);
  }
  arm(dt, w, s = this.armS || 'R', p = this.k.brust) { this.armW += (w - this.armW) * Math.min(1, dt * (w > this.armW ? 7 : 5)); this.armS = s; this.M.zielArm(s, p, this.armW); }
  ende(pause = null) { this.angriff = null; const [a, b] = this.pause; this.kalt = pause ?? (a + Math.random() * (b - a)) * (1 - 0.35 * this.wut); this.zeige('Stehen', { blende: 0.4 }); if (this.zone('Nacken').zustand === 'aus' && this.lebt) this.zone('Nacken').setzen('an'); }
  angreifen(dt, f, w) {
    const A = this.angriff; A.t += dt * A.tempo; const im = A.t >= A.von && A.t <= A.bis;
    // Beim Ausholen dreht er noch mit und zielt, im Schlag nicht mehr: rechtzeitig wegziehen lohnt sich
    if (A.t < A.von * 0.8 && A.art !== 'schutz') { const q = 1.5 * A.tempo * dt; this.gier += klemm(w, -q, q); A.ziel.copy(f).addScaledVector(this.k.tempo3, Math.min(0.55, (A.von - A.t) / A.tempo * 0.8)); }   // zielt dorthin, wo man gleich ist
    {  }
    if (A.art === 'hand' || A.art === 'griff') {
      const zu = A.t > A.von * 0.72 && A.t < A.bis ? (A.art === 'griff' ? 0.9 : 0.6) : 0; this.arm(dt, zu, A.s, A.ziel);
      const h = this.M.punkt('Hand_' + A.s, _d), g = this.M.punkt('Finger_' + A.s, _e); if (this.handDa && dt) this.handV.subVectors(h, this.handA).divideScalar(dt); (this.handA ||= new T.Vector3()).copy(h); this.handDa = true;
      if (im && !A.getroffen) {
        const ba = _a.subVectors(g, h), u = klemm(_b.subVectors(f, h).dot(ba) / Math.max(0.01, ba.dot(ba))), l = _c.copy(h).addScaledVector(ba, u).distanceTo(f);
        const n = A.art === 'hand' ? this.naehe(f, _f, c => c.n === 'Unterarm_' + A.s) : 9;
        if (l < (A.art === 'griff' ? 3.6 : 3.5) * this.mass || n < 1.6) { A.getroffen = true; if (A.art === 'griff') { if (this.k.greifen(this)) { this.gegriffen = true; this.zustand = 'fest'; this.angriff = null; this.arm(1, 0); this.zeige('Halten_R', { blende: 0.2 }); return; } } else this.k.verletzen(this.handV.lengthSq() > 4 ? _f.copy(this.handV).normalize() : _f.subVectors(f, this.p).setY(0).normalize(), 24); }
      }
      if (im && !A.zisch) { A.zisch = true; this.k.ton.wucht(); this.k.luftzug(h, this.handV); }
    } else if (A.art === 'boden') { this.arm(dt, 0); if (im && !A.getroffen) { A.getroffen = true; const p = this.M.punkt('Finger_L', _d).add(this.M.punkt('Finger_R', _e)).multiplyScalar(0.5); p.y = 0; this.k.schockwelle(p.clone(), 24 * this.mass); } }
    else if (A.art === 'fuss') { if (im && !A.getroffen) { A.getroffen = true; const p = this.fuss('R', _d); this.k.schockwelle(p.clone(), 13 * this.mass); } }
    else if (A.art === 'schutz') { const z = this.zone('Nacken'); if (A.t > 0.4 && A.t < A.c.dauer - 0.45) { if (z.zustand === 'an') z.setzen('aus'); } else if (A.t > A.c.dauer - 0.45 && z.zustand === 'aus') z.setzen('an'); }
    if (A.t >= A.c.dauer) this.ende();
  }

  // ---------- Treffer ----------
  // wucht in m/s. Gibt 'kerbe' | 'knie' | 'kniefall' | 'tod' | 'abprall' zurück
  treffer(zone, wucht) {
    if (zone.name === 'Nacken') {
      if (wucht < (this.kniet ? 9 : 24)) return 'abprall';
      this.kerben++;                                                  // jeder Schnitt genau eine Kerbe: drei Anläufe, dann fällt er
      if (this.kerben >= this.kerbenVoll) { this.sterben(); return 'tod'; }
      if (!this.kniet) { this.angriff = null; this.arm(1, 0); this.zustand = 'fest'; this.zone('Nacken').setzen('aus'); this.zeige('Treffer', { neu: true, blende: 0.08, beiEnde: () => { if (this.zustand === 'fest' && this.lebt) { this.zustand = 'ruhe'; this.beginnen('Nacken_Schutz', { art: 'schutz' }); } } }); }   // danach hält er die Hand davor
      else { this.zone('Nacken').setzen('aus'); this.taumelT = 0.7; }          // er bäumt sich auf und schüttelt einen ab
      return 'kerbe';
    }
    zone.setzen('zerschlagen'); const o = this.zone(zone.name === 'Knie_L' ? 'Knie_R' : 'Knie_L');
    if (o.zustand !== 'zerschlagen') {
      // Er zieht das andere Bein weg und schlägt zurück: zwei Knie in einem Zug gibt es nicht
      o.setzen('aus'); this.knieT = 3.2 / this.tempo0; this.angriff = null; this.arm(1, 0); this.zustand = 'fest';
      this.zeige('Treffer', { neu: true, blende: 0.08, tempo: 1.5, beiEnde: () => { if (this.zustand === 'fest' && this.lebt) { this.zustand = 'ruhe'; this.ende(0.05); } } }); return 'knie';
    }
    this.taumeln(); return 'kniefall';
  }
  taumeln() { this.angriff = null; this.knieT = 0; this.zustand = 'taumel'; this.taumelT = 8.5; this.v = 0; this.zone('Nacken').setzen('an'); this.zeige('Taumeln_Start', { neu: true, blende: 0.15, beiEnde: () => { if (this.zustand === 'taumel') this.zeige('Taumeln', { blende: 0.15 }); } }); }
  aufstehen() { this.zustand = 'fest'; this.zeige('Taumeln_Ende', { neu: true, blende: 0.2, beiEnde: () => { if (!this.lebt) return; for (const n of ['Knie_L', 'Knie_R']) this.zone(n).setzen('an'); this.zone('Nacken').setzen('an'); this.k.brueller(this); this.k.schockwelle(this.p.clone().setY(0), 20 * this.mass); this.zeige('Droehnen', { neu: true, beiEnde: () => { if (this.lebt) { this.zustand = 'ruhe'; this.ende(0.4); } } }); } }); }
  sterben() { this.lebt = false; this.angriff = null; this.zustand = 'tot'; this.arm(1, 0); this.M.zielBlick(null); for (const n of ['Knie_L', 'Knie_R', 'Nacken']) this.zone(n).setzen(n === 'Nacken' ? 'zerschlagen' : 'aus'); }
  fallen(beiEnde) { this.zeige('Tod', { neu: true, blende: 0.2, beiEnde }); }
  // Figur hat sich aus der Faust geschnitten oder wurde zerdrückt
  oeffnen(frei) { this.gegriffen = false; this.zeige(frei ? 'Loslassen_R' : 'Zerdruecken_R', { neu: true, blende: 0.1, beiEnde: () => { if (this.lebt) { this.zustand = 'ruhe'; this.ende(frei ? 1.3 : 1.8); } } }); }
  aufwachen(beiEnde) { this.zustand = 'fest'; this.zeige('Auftritt', { neu: true, blende: 0, beiEnde: () => { this.zeige('Droehnen', { neu: true, blende: 0.3, beiEnde: () => { if (this.zustand === 'fest') { this.zustand = 'ruhe'; this.ende(0.8); } beiEnde?.(); } }); } }); }
  wach() { for (const n of ['Nacken', 'Knie_L', 'Knie_R']) this.zone(n).setzen('an'); this.zustand = 'ruhe'; this.ende(1); }
}
