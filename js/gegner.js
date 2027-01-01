// Ein Requiem im Kampf: Körper zum Festhalten und Anstoßen, Verhalten, Angriffe. Modell und Bewegungen kommen aus riese.js.
// Grundsätze: jeder Angriff kündigt sich an (Ausholen, Knarren, Blick), der Arm geht wirklich dorthin, wo die Figur ist, und
// nach jedem Angriff bleibt eine Lücke. Der Riese ist träge: er merkt spät, wohin man fliegt (seh), dreht mit dreh Grad je Sekunde
// und macht zwischen zwei Drehungen Pause. Im Rücken greift er nicht an. Wer um ihn herumfliegt, kommt also an den Nacken; das muss
// ein Mensch mit zwei Daumen schaffen, nicht nur ein Bot.
// Fallen beide Knie, kniet er und der Nacken liegt offen. Je mehr Kerben im Nacken, desto wütender wird er.
// Der Prior hat statt der Knie zwei Masken am Hinterkopf (masken): er sieht damit nach hinten und schlägt auch dorthin. Bricht eine, nimmt er
// die Hände vom Nacken vors Gesicht. Sind beide weg, bleiben die Hände dort: er ist hinten blind, schlägt auf
// gut Glück um sich und deckt den Nacken nur noch kurz nach einem Schnitt. Wo die Hände sind, weiß das Modell (riese.js, verhuellt).
// Die Amme (gelenke) trägt eine Haube über dem Nacken. Alle paar Sekunden geht sie an die Wand und greift hinein (ernte, Plätze der Welt).
// Solange die Hand feststeckt, liegt das Handgelenk offen: wer es aufschneidet, reißt ihr die Haube vom Nacken. Wer es nicht schafft, sieht sie
// fressen, und beim ersten Mal schließt sich eine ihrer Wunden.
// Der Bruder (straenge) hängt an drei Strängen, die ihm im Nacken stecken. Wer einen kappt, legt den Nacken für ein paar Sekunden frei. Sind alle
// drei weg, bleibt er offen. Er wirft Haken wie wir (Angriff 'wurf', bruder.js). Sein Mund ist zugenäht: Erst wenn nur noch eine Wunde
// fehlt, reißt er sich die Fäden heraus (aufreissen) und frisst wie die anderen.
// Alle anderen jagen (jagd): alle paar Sekunden packt sie der Hunger, sie suchen sich einen Bewohner aus (bewohner.js), gehen hin und fressen ihn
// (Angriff 'mahl', fressen.js). So lange achten sie nicht auf einen und der Nacken liegt frei. Wer dabei schneidet, rettet den Menschen.
import * as T from 'drei';

const winkel = a => Math.atan2(Math.sin(a), Math.cos(a)), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _d = new T.Vector3(), _e = new T.Vector3(), _f = new T.Vector3();

const STECKT = 0.62;   // so langsam läuft die Zeit der Amme, solange die Hand feststeckt: aus 4,5 s werden gut 7
const OFFEN = 0.75;    // und so langsam, solange sie an der Wand lehnt und der Nacken frei liegt: aus 6 s werden 8
export class Gegner {
  // k: Kampf (Figur, Töne, Effekte), o: { mass, wut, kerben, ort, blick }
  constructor(k, modell, { mass = 1, groesse = 1, kerben = 3, ort = new T.Vector3(), blick = 0, tempo = 1, dreh = 26, pause = [1, 1.8], raum = 54, angriffe = null, knie = false, masken = false, gelenke = false, straenge = false, vonOben = false, leicht = false, spaeter = false, name = '', id = name } = {}) {
    Object.assign(this, { k, M: modell, mass, groesse, kerbenVoll: kerben, ort: ort.clone(), blick0: blick, tempo0: tempo, drehGrad: dreh, pause, raum, angriffe, vonOben, leicht, spaeter, name, id, seh: new T.Vector3() });   // mass = Höhe / 26 m, groesse = Maßstab des Modells
    if (!knie) for (const n of ['Knie_L', 'Knie_R']) { const z = modell.zone(n); if (z) z.schwach = false; }   // nur wer Knie hat, die brechen (Omen), zeigt sie als Ziel
    this.masken = masken; this.gelenke = gelenke; this.straenge = straenge; this.paar = masken ? ['Maske_L', 'Maske_R'] : straenge ? ['Strang_L', 'Strang_M', 'Strang_R'] : gelenke ? ['Gelenk_L', 'Gelenk_R'] : ['Knie_L', 'Knie_R'];   // was man brechen kann, damit der Nacken frei wird
    this.schwachstellen = ['Nacken', ...this.paar].filter(n => modell.zone(n)?.schwach);
    // Körper als Kapseln aus den Zonen des Modells (Kopf, Brust, Arme, Beine …), ohne die Schwachstellen
    this.kapseln = Object.values(modell.zonen).filter(z => !z.schwach).map(z => ({ n: z.name, z, k: z.knoten, a: new T.Vector3(), b: new T.Vector3(), r: z.r }));
    modell.beiTritt = (t, clip) => { if (/^Fressen/.test(clip)) { this.k.fressen.schlag(this, t, clip); return; } const c = modell.daten(clip), i = c.tritte.indexOf(t), geht = clip === 'Gehen' || clip.startsWith('Drehen'), p = this.fuss(c.fuss?.[i] || (i % 2 ? 'L' : 'R'), _d); this.k.beben(p, (geht ? 0.5 : 1) * this.mass); if (this.lebt) this.k.bewohner.tritt(p, 2.1 * this.mass); };
    modell.beiStoss = () => this.k.brueller(this);
    this.p = modell.gruppe.position; this.handV = new T.Vector3();
    // Wo vor ihm sich die Hand schließt, sagt der Clip: so weit weg muss er stehen (reich), so weit seitlich liegt sie (quer, Bogenmaß)
    // mund = wo beim Biss sein Mund ist. Beides im Rahmen des Riesen, Maß 26 m hoch
    // dran = wo der Mensch dazwischen ist. Mehr weiß umriss()
    this.p.set(0, 0, 0); modell.gruppe.rotation.y = 0; this.mahlzeiten = Object.keys(modell.clips).filter(n => /^Fressen/.test(n)).map(name => {
      const c = modell.daten(name), o = c.opfer?.[0] || {}, bei = (t, k) => { modell.aktion.time = t; modell.bild(0); return (modell.punkt(k, new T.Vector3()) || modell.punkt('Kopf', new T.Vector3())).divideScalar(mass); }; modell.spiele(name, { blende: 0 });
      const hand = bei(o.greift ?? c.fressen[0], o.knoten || c.beute || 'Faust_R'), mund = bei(o.biss ?? c.fressen[2], c.mund || 'Mund');
      const fl = c.fliesst && modell.k('Ausfluss') ? c.fliesst[0] + 1 : 0, maul = bei(c.fressen[1], c.mund || 'Mund'), aus = fl ? bei(fl, 'Ausfluss') : null;
      const g = o.greift ?? c.fressen[0], b = o.biss ?? c.fressen[2], tm = g + 0.6 * (b - g), dran = bei(tm, c.mund || 'Mund'), schnappt = o.knoten === 'Beute_M'; if (!schnappt) dran.lerp(bei(tm, o.knoten || c.beute || 'Faust_R'), 0.6);
      return { name, c, hand, mund, maul, aus, dran, schnappt, lang: b - g > 2.6, zeiten: { g, b, e: (o.faellt ?? c.fressen[3] ?? b + 1) - 0.1, fl }, reich: Math.hypot(hand.x, hand.z) * mass, quer: Math.atan2(hand.x, hand.z) };
    });
    this.neu(false);
  }
  neu(wach) {
    this.kerben = 0; this.lebt = true; this.jaegt = !this.gelenke && !this.straenge; this.zugenaeht = this.straenge; if (this.straenge) { this.M.mundAuf(false); this.M.maskeAb(false); this.k.teile?.heilen(); } this.zustand = wach ? 'ruhe' : 'schlaf'; this.p.copy(this.ort); this.kniT = 0; this.M.gruppe.visible = true; this.gier = this.blick0; this.kalt = 1.6; this.angriff = null; this.gegriffen = false; this.t = 0; this.v = 0; this.zuletzt = ''; this.wachT = 0; this.knieT = 0; this.nackenZu = 0; this.drehPause = 1; this.sehT = 0; this.drehF = 0; this.trauer = 0; this.satt = false; this.mahlT = 4 + Math.random() * 4; this.jagd = null; this.zwang = null; this.ernte = null; this.ernteT = 5; this.ernteOrt = null; this.M.kopflicht(wach ? 1 : 0);
    this.M.gruppe.rotation.y = this.gier; this.M.zielArm('L', this.p, 0); this.M.zielArm('R', this.p, 0); this.armW = 0;
    for (const n of ['Nacken', ...this.paar]) this.zone(n).setzen(wach && !n.startsWith('Gelenk') ? 'an' : 'aus'); if (wach) this.decken(); this.M.spiele(wach ? 'Stehen' : 'Schlafen', { blende: 0 }); this.clip = wach ? 'Stehen' : 'Schlafen'; this.schritt(0);
  }
  get schwelle() { return this.kniet || this.leicht ? 0 : this.k.haken.hilfe ? 13 : 17; }   // so schnell muss der Schnitt in den Nacken sein (m/s); Daumen bekommen etwas nach, der Erste verzeiht alles
  get wut() { return Math.min(1, this.kerben / this.kerbenVoll + this.trauer * 0.5); }   // trauer: der Zwilling ist gefallen
  get kniet() { return this.zustand === 'taumel'; }
  // Punkte auf seiner Haut in den Haltungen t (s) eines Clips, im Rahmen des Riesen: So weiß die Kamera der Szene, wo nichts davor ist (auftritt.js).
  // Stellt ihn dafür kurz um, also nur vor einem Clip mit blende: 0 aufrufen
  umriss(name, t, zahl = 520) {
    const M = this.M, netze = [], L = []; M.gruppe.traverse(o => { if (o.isSkinnedMesh && o.visible) netze.push(o); }); const alle = netze.reduce((s, o) => s + o.geometry.attributes.position.count, 0), je = Math.max(1, Math.floor(alle / zahl)), c = Math.cos(this.gier), s = Math.sin(this.gier); M.spiele(name, { blende: 0 });
    for (const z of t) { M.aktion.time = Math.max(0, Math.min(z, M.daten(name).dauer - 0.05)); M.bild(0); M.gruppe.updateMatrixWorld(true); for (const o of netze) for (let i = Math.floor(je / 2), n = o.geometry.attributes.position.count; i < n; i += je) { const v = o.getVertexPosition(i, _d).applyMatrix4(o.matrixWorld).sub(this.p).divideScalar(this.mass); L.push({ x: v.x * c - v.z * s, y: v.y, z: v.x * s + v.z * c }); } } return L;
  }
  zeige(name, o = {}) { if (this.clip === name && !o.neu) return; if (!this.M.hat(name)) { o.beiEnde?.(); return; } this.clip = name; this.clipT = 0; this.clipTempo = o.tempo || 1; this.M.spiele(name, { blende: 0.25, ...o }); }
  zone(n) { const z = this.M.zone(n); return z && (z.schwach || !/Nacken|Knie/.test(n)) ? z : (this.keine ||= { name: '', p: new T.Vector3(0, -999, 0), r: 0, zustand: 'aus', setzen() {} }); }
  get blind() { return (this.masken || this.straenge) && this.paar.every(n => this.zone(n).zustand === 'zerschlagen'); }   // Prior: beide hinteren Gesichter sind weg. Bruder: alle Stränge sind gekappt
  get steht() { return this.straenge && this.blind && this.M.hat('Frei') ? 'Frei' : 'Stehen'; }
  decken() { if (this.masken || this.gelenke || this.straenge) { this.nackenZu = 1e9; this.zone('Nacken').setzen('aus'); } }
  get knie() { return !!this.M.zone('Knie_L')?.schwach; }
  // Nacken: nach jedem Schnitt schützt er ihn, bis ein Knie bricht (oder nach langer Zeit von selbst)
  nacken(auf) { if (!this.lebt) return; this.nackenZu = auf ? 0 : this.gelenke || ((this.masken || this.straenge) && !this.blind) ? 1e9 : this.knie ? 13 : 4; this.zone('Nacken').setzen(auf ? 'an' : 'aus'); }

  // ---------- Körper ----------
  lage() { for (const c of this.kapseln) { c.a.copy(c.z.a); c.b.copy(c.z.b); } }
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
    this.M.gruppe.rotation.y = this.gier; this.M.bild(dt); this.gier += this.M.drehDelta * (this.drehF || 0); this.lage();
  }
  fuss(s, z) { this.M.punkt('Ballen_' + s, z); z.y = 0; return z; }

  denken(dt) {
    const f = this.k.brust, wahr = winkel(Math.atan2(f.x - this.p.x, f.z - this.p.z) - this.gier), auge = this.masken && this.zone(wahr > 0 ? 'Maske_L' : 'Maske_R').zustand !== 'zerschlagen';
    // Was er sieht, hinkt hinterher: vorn wenig, im Rücken lange
    this.seh.lerp(f, 1 - Math.exp(-dt * (Math.abs(wahr) > 1.8 && !auge ? 0.55 : 1.9)));
    let dx = this.seh.x - this.p.x, dz = this.seh.z - this.p.z, d = Math.hypot(dx, dz) / this.mass, w = winkel(Math.atan2(dx, dz) - this.gier); const h = f.y / this.mass, wild = 1 + 0.28 * this.wut;
    if (this.zustand !== 'taumel') this.M.zielBlick(this.seh); else this.M.zielBlick(null);
    this.M.arbeitet = !!this.angriff; this.mahlT -= dt;
    if (this.nackenZu > 0 && !this.kniet && (this.nackenZu -= dt) <= 0) { this.nacken(true); }
    if (this.knieT > 0 && (this.knieT -= dt) <= 0) for (const n of this.paar) if (this.zone(n).zustand === 'aus') this.zone(n).setzen('an');
    if (this.zustand === 'fest') {
      this.arm(dt, 0); if (this.offen && this.gelenke) this.M.aktion.timeScale = this.M.tempo = this.clipTempo = this.clipT > this.offen[0] && this.clipT < this.offen[1] ? OFFEN : 1;
      if (this.offen) this.zone('Nacken').setzen(this.clipT >= this.offen[0] && (this.blind || this.clipT <= this.offen[1]) ? 'an' : 'aus'); return;                 // Szene oder einzelner Clip führt
    }
    if (this.zustand === 'taumel') { this.arm(dt, 0); this.taumelT -= dt; if (this.taumelT <= 0) this.aufstehen(); return; }
    if (this.angriff) { this.angreifen(dt, f, w); return; }
    this.drehPause -= dt;
    this.arm(dt, 0); this.kalt -= dt * wild;
    // Drehen: träge, damit man ihn umfliegen kann. Weit weg: ein paar Schritte hinterher
    const rate = 1.3 * (1 + 0.15 * this.wut) * this.tempo0; let geht = false;
    // Zeit zum Ernten: sie geht zum nächsten Loch in der Wand und achtet dabei auf nichts anderes
    if (this.gelenke && !this.ernte && (this.ernteT -= dt) <= 0 && this.k.angreifbar) { let w0 = 1e9; for (const o of this.k.ort.ernte) { const l = Math.hypot(o.x - this.p.x, o.z - this.p.z) + (o === this.ernteOrt ? 30 : 0); if (l < w0) { w0 = l; this.ernte = o; } } this.ernteOrt = this.ernte; this.ernteL = 14; this.k.geholt(this); }
    if (this.ernte) {
      const o = this.ernte; dx = o.x - this.p.x; dz = o.z - this.p.z; const l = Math.hypot(dx, dz); this.M.zielBlick(o.loch);
      if (l > 5 && (this.ernteL -= dt) > 0) { d = 99; w = winkel(Math.atan2(dx, dz) - this.gier); } else { d = 0; w = winkel(o.gier - this.gier); this.gier += klemm(w, -0.4, 0.4) * dt; if (Math.abs(w) < 0.3) { this.greiftWand(o); return; } }
    }
    if (!this.jagd && this.mahlT <= 0 && this.jaegt && this.kalt < 1.2 && !(d < 11 && Math.abs(w) < 0.9)) this.jagen();
    if (this.jagd) {
      const { b, m } = this.jagd; dx = b.p.x - this.p.x; dz = b.p.z - this.p.z; const l = Math.hypot(dx, dz), weit = l - m.reich; this.M.zielBlick(b.p); w = winkel(Math.atan2(dx, dz) - m.quer - this.gier); d = 0;
      if ((this.jagdT -= dt) <= 0 || b.G !== this || b.art === 'weg') { this.ablassen(3); }
      else if (b.art === 'liegt' && weit < 3.2 * this.mass && weit > -5 * this.mass && Math.abs(w) < 0.5) { this.jagd = null; this.beginnen(m.name, { art: 'mahl', b, m }); return; }
      else if (weit > 2 * this.mass) d = 99; else if (Math.abs(w) <= 0.55) this.gier += klemm(w, -0.6, 0.6) * dt;
    }
    if (this.dreht && this.clip.startsWith('Drehen') && this.clipT < this.M.daten(this.clip).dauer - 0.25) { /* Schritt zu Ende führen */ }
    else if (Math.abs(w) > 0.55 && this.drehPause <= 0) { const n = w > 0 ? 'Drehen_L90' : 'Drehen_R90', voll = this.drehGrad * wild * this.M.daten(n).dauer / rate / 90; this.dreht = true; this.drehPause = this.M.daten(n).dauer / rate + 0.45; this.drehF = Math.min(voll, Math.max(0.3, Math.abs(w) / 1.571)); this.zeige(n, { tempo: rate, neu: true, blende: 0.35 }); }
    else { this.dreht = false; if (Math.abs(w) < 0.9 && (d > (this.ernte || this.jagd ? 90 : 23) || (d > 15 && this.clip === 'Gehen' && !this.ernte && !this.jagd))) { geht = true; this.gier += klemm(w, -0.35, 0.35) * dt; } }
    const eilt = this.ernte ? 1.6 : this.jagd ? 1.35 : 1, c = this.M.daten('Gehen'), v = geht ? (c?.tempo || 4) * this.groesse * 1.35 * wild * this.tempo0 * eilt : 0; this.v += (v - this.v) * Math.min(1, dt * 2.4);
    if (geht) this.zeige('Gehen', { tempo: 1.35 * wild * this.tempo0 * eilt, blende: 0.4 }); else if (!this.dreht) this.zeige(this.steht, { blende: 0.45, tempo: this.tempo0 });
    if (this.v > 0.05) { this.p.x += Math.sin(this.gier) * this.v * dt; this.p.z += Math.cos(this.gier) * this.v * dt; }
    // nicht durch die Bäume, nicht aus der Lichtung
    for (const b of this.k.staemme) { const x = this.p.x - b.x, z = this.p.z - b.z, l = Math.hypot(x, z), m = b.r + 6.5 * this.mass; if (l < m && l > 0.1) { this.p.x += x / l * (m - l); this.p.z += z / l * (m - l); } }
    for (const b of this.k.ort.sperre || []) { const x = this.p.x - b.x, z = this.p.z - b.z, l = Math.hypot(x, z), m = b.r + 6.5 * this.mass; if (l < m && l > 0.1) { this.p.x += x / l * (m - l); this.p.z += z / l * (m - l); } }
    { const x = this.p.x - this.ort.x, z = this.p.z - this.ort.z, l = Math.hypot(x, z); if (l > this.raum) { this.p.x = this.ort.x + x / l * this.raum; this.p.z = this.ort.z + z / l * this.raum; } }
    // stehen mehrere da, halten sie Abstand, und nur einer holt aus
    let dran = true; for (const g of this.k.trupp) { if (g === this || !g.lebt) continue; const x = this.p.x - g.p.x, z = this.p.z - g.p.z, l = Math.hypot(x, z) || 1, m = 7.5 * (this.mass + g.mass); if (l < m) { const q = Math.min(m - l, 3 * dt); this.p.x += x / l * q; this.p.z += z / l * q; } if (g.angriff && g.angriff.t < g.angriff.bis) dran = false; }
    if (this.kalt <= 0 && dran && !this.ernte && !this.jagd && this.k.angreifbar) this.waehlen(d, w, h);
  }
  // Angriff nach der Lage der Figur; nie zweimal derselbe hintereinander, wenn etwas anderes passt
  waehlen(d, w, h) {
    const L = [], a = Math.abs(w), s = w > 0 ? 'L' : 'R', dazu = (n, g, o = {}) => { if (this.M.hat(n) && (!this.angriffe || this.angriffe.includes(n))) L.push([n, g * (this.zuletzt === n ? 0.25 : 1), o]); };
    if (h < 6 && d < 24 && a < 1.1) dazu('Schlag_Boden', 3, { art: 'boden' });
    if (h < 7 && d < 11 && this.M.hat('Stampfen')) dazu('Stampfen', 2.5, { art: 'fuss' });
    if ((h > 4 || !this.M.hat('Schlag_Boden')) && h < 34 && d < 27 && a < 1.45) dazu('Wischen_' + s, 3, { art: 'hand', s });
    if (h > 5 && h < 32 && d > 4 && d < 25 && a < 1) dazu('Greifen_R', 2.6, { art: 'griff', s: 'R' });
    if (h > 13 && d < 15 && a > 1.9 && this.zone('Nacken').zustand === 'an') dazu('Nacken_Schutz', 2.2 + this.kerben, { art: 'schutz' });
    if (d > 9 && d < 62 && a < 0.6 && this.M.hat('Sprung')) dazu('Sprung', 5, { art: 'sprung' });
    // Der Prior schlägt mit den Rückenarmen nach hinten, solange das Gesicht auf der Seite sieht. Blind schlägt er auf gut Glück zu
    if (this.masken && h > 4 && h < 34 && d < 21 && a > 1.5) { const t = this.blind && Math.random() < 0.5 ? (s === 'L' ? 'R' : 'L') : s; dazu('Hinten_' + t, this.zone('Maske_' + t).zustand === 'zerschlagen' && !this.blind ? 0.8 : 3, { art: 'hand', s: t, hinten: true }); }
    // Das Klagelied der Kantorin: überall in ihrer Nähe, vor allem wenn man hinter ihr ist. Dabei hebt sich der Schleier
    if (this.name === 'weide' && d < 46) dazu('Droehnen', a > 1.3 ? 4 : 2.2, { art: 'lied' });
    // Der Bruder wirft Haken, so wie wir: nach vorn, weiter als jeder Arm
    if (this.straenge && d > 10 && d < 34 && a < 1.3) dazu('Wurf_' + s, 3.4, { art: 'wurf', s });
    if (!L.length) { this.kalt = 0.15; return; }
    let r = Math.random() * L.reduce((q, x) => q + x[1], 0), i = 0; while (i < L.length - 1 && (r -= L[i][1]) > 0) i++;
    this.beginnen(L[i][0], L[i][2]);
  }
  // Hunger: den Nächstbesten aussuchen. Er läuft weg und stolpert, die Hand greift erst zu, wenn er liegt
  jagen() {
    if (this.k.phase !== 'kampf' || !this.k.fressen.frei || this.k.trupp.some(g => g !== this && g.jagd)) return;
    const L = this.mahlzeiten.filter(q => q.name !== this.zuletztMahl || this.mahlzeiten.length < 2), m = L[Math.floor(Math.random() * L.length)], v = (this.M.daten('Gehen')?.tempo || 3) * this.groesse * 1.8 * this.tempo0, b = this.k.bewohner.beute(this, m.reich, Math.max(9 * this.mass, v * 5)); if (!b) { this.mahlT = 1.5; return; }
    this.jagd = { b, m }; this.jagdT = 12; this.zuletztMahl = m.name; this.k.jagt(this);
  }
  ablassen(t) { if (this.jagd) { this.k.bewohner.loslassen(this.jagd.b.G === this ? this.jagd.b : null); this.jagd = null; } this.mahlT = Math.max(this.mahlT, t); }
  beginnen(name, o) {
    const c = this.M.daten(name); if (!c) return; const tempo = (1.3 + 0.2 * this.wut) * this.tempo0 * (this.k.haken.hilfe ? 0.9 : 1);
    this.angriff = { name, c, tempo, ...o, t: 0, von: c.absprung ?? c.treffer?.[0] ?? c.dauer * 0.45, bis: c.landung ?? c.treffer?.[1] ?? c.dauer * 0.6, getroffen: false, ziel: this.k.brust.clone() }; this.zuletzt = name; this.v = 0;
    this.zeige(name, { tempo, blende: 0.22, neu: true }); this.handDa = false;
    if (o.art === 'mahl') { if (this.straenge) this.nacken(true); this.mahlT = c.dauer + 13 + Math.random() * 8; this.angriff.mahl = this.k.fressen.beginnen(this, c, o.b); this.angriff.tempo = 1; this.M.tempo = this.clipTempo = 1; this.M.aktion.timeScale = 1; this.angriff.von = c.fressen[0]; this.angriff.bis = c.fressen[2]; this.k.ton.knarren(0.8, 1 / Math.sqrt(this.mass)); }
    else if (o.art !== 'schutz') { this.k.ton.knarren(this.angriff.von / tempo, 1 / Math.sqrt(this.mass)); this.k.warnen(this, this.angriff); } else this.k.ton.knarren(0.4, 1.3);
  }
  // Die Hand geht in die Wand: links oder rechts, je nachdem, wo das Loch liegt. Bis zum Griff rückt sie sich zurecht
  greiftWand(o) {
    const s = this.zuletzt === 'Wand_L' ? 'R' : 'L', name = 'Wand_' + s, c = this.M.daten(name); this.ernte = null; if (!c) { this.ernteT = 1e9; return; }
    this.angriff = { name, c, tempo: 1, art: 'wand', s, o, t: 0, von: c.haengt[0], bis: c.haengt[1], getroffen: false, ziel: o.loch.clone() }; this.zuletzt = name; this.v = 0; this.zeige(name, { blende: 0.3, neu: true }); this.k.ton.knarren(1, 0.6);
  }
  arm(dt, w, s = this.armS || 'R', p = this.k.brust) { if (this.zwang) { w = 1; s = 'R'; p = this.zwang; } this.armW += (w - this.armW) * Math.min(1, dt * (w > this.armW ? 7 : 5)); this.armS = s; this.M.zielArm(s, p, this.armW); }
  ende(pause = null) { this.angriff = null; if (this.gelenke) { this.M.zielArm('L', this.p, 0); this.M.zielArm('R', this.p, 0); } if ((this.masken || this.straenge) && this.lebt) for (const n of this.paar) if (this.zone(n).zustand === 'aus') this.zone(n).setzen('an'); const [a, b] = this.pause; this.kalt = pause ?? (a + Math.random() * (b - a)) * (1 - 0.35 * this.wut); this.zeige(this.steht, { blende: 0.4 }); if (this.zone('Nacken').zustand === 'aus' && this.lebt && !(this.nackenZu > 0)) this.zone('Nacken').setzen('an'); }
  // Solange die Hand steckt, läuft die Zeit für sie langsamer. Hat sie einen gerade mit der anderen erwischt, noch einmal: man kommt noch hin
  steckt(A) { return A.t > A.von + 0.3 && A.t < A.bis - 0.3 ? STECKT * (A.getroffen ? 0.6 : 1) : 1; }
  angreifen(dt, f, w) {
    const A = this.angriff; A.t += dt * A.tempo * (A.art === 'wand' ? this.steckt(A) : 1); const im = A.t >= A.von && A.t <= A.bis;
    // Beim Ausholen dreht er noch mit und zielt, im Schlag nicht mehr: rechtzeitig wegziehen lohnt sich
    if (A.t < A.von * 0.8 && A.art !== 'schutz' && A.art !== 'mahl' && A.art !== 'wand') { const q = 0.5 * dt; this.gier += klemm(w, -q, q); A.ziel.copy(f).addScaledVector(this.k.tempo3, Math.min(0.5, (A.von - A.t) / A.tempo * 0.55)); }   // zielt dorthin, wo man gleich ist
    if (A.art === 'hand' || A.art === 'griff') {
      const zu = A.t > A.von * 0.72 && A.t < A.bis ? (A.art === 'griff' ? 0.9 : 0.6) : 0; this.arm(dt, A.hinten ? 0 : zu, A.s, A.ziel);
      const R_ = A.hinten ? 'R' : '', zh = this.zone((this.straenge && A.art === 'hand' ? 'Sichel_' : R_ + 'Hand_') + A.s), h = _d.copy(zh.a), g = _e.copy(zh.b); if (this.handDa && dt) this.handV.subVectors(h, this.handA).divideScalar(dt); (this.handA ||= new T.Vector3()).copy(h); this.handDa = true;
      if (im && !A.getroffen) {
        const ba = _a.subVectors(g, h), u = klemm(_b.subVectors(f, h).dot(ba) / Math.max(0.01, ba.dot(ba))), l = _c.copy(h).addScaledVector(ba, u).distanceTo(f);
        const n = A.art === 'hand' ? this.naehe(f, _f, c => c.n === R_ + 'Unterarm_' + A.s) : 9;
        if (l < Math.max(2.1, (A.art === 'griff' ? 3.4 : 3.6) * this.mass) || n < 1.3) { A.getroffen = true; if (A.art === 'griff') { if (this.k.greifen(this)) { this.gegriffen = true; this.zustand = 'fest'; this.angriff = null; this.arm(1, 0); this.zeige('Halten_R', { blende: 0.2 }); return; } } else this.k.verletzen(this.handV.lengthSq() > 4 ? _f.copy(this.handV).normalize() : _f.subVectors(f, this.p).setY(0).normalize(), 14 + 10 * this.mass); }
      }
      if (im && !A.zisch) { A.zisch = true; this.k.ton.wucht(); this.k.luftzug(h, this.handV); }
    } else if (A.art === 'boden') { this.arm(dt, 0); if (A.t >= A.von && !A.getroffen) { const p = this.M.punkt('Faust_L', _d).add(this.M.punkt('Faust_R', _e)).multiplyScalar(0.5); if (p.y > 3 * this.mass && A.t < A.bis) return; A.getroffen = true; p.y = 0; /* erst wenn die Fäuste unten sind */ this.k.schockwelle(p.clone(), 22 * this.mass); } }
    else if (A.art === 'fuss') { if (im && !A.getroffen) { A.getroffen = true; const p = this.fuss('R', _d); this.k.schockwelle(p.clone(), 13 * this.mass); } }
    else if (A.art === 'wand') {
      const o = A.o, z = this.zone('Gelenk_' + A.s), [, , b] = A.c.fressen || [0, 0, 1e9], steckt = A.t >= A.von && A.t <= A.bis; this.M.zielBlick(A.t < A.bis ? o.loch : null);
      if (A.t < A.von) { const u = 1 - Math.exp(-dt * 2.2); this.p.x += (o.x - this.p.x) * u; this.p.z += (o.z - this.p.z) * u; this.gier += winkel(o.gier - this.gier) * u; }
      this.M.aktion.timeScale = this.M.tempo = this.steckt(A); this.arm(dt, A.t > A.von - 0.45 && A.t < A.bis + 0.15 ? 1 : 0, A.s, o.loch);
      // Die freie Hand tastet nach einem: sie folgt träge, wer in Bewegung bleibt, entkommt ihr
      { const f_ = A.s === 'L' ? 'R' : 'L', an = A.t > A.von + 0.8 && A.t < A.bis - 0.4 && !A.getroffen; (A.tast ||= this.seh.clone()).lerp(f, 1 - Math.exp(-dt * 1.15)); this.M.zielArm(f_, A.tast, an ? 0.85 : 0); if (an && !A.warn && f.distanceTo(z.p) < 45) { A.warn = true; this.k.warnen(this, A); }
        if (an && A.t > A.von + 1.4) { const zh = this.zone('Hand_' + f_), h = _d.copy(zh.a), ba = _a.subVectors(_e.copy(zh.b), h), u = klemm(_b.subVectors(f, h).dot(ba) / Math.max(0.01, ba.dot(ba))); if (_c.copy(h).addScaledVector(ba, u).distanceTo(f) < 2.5 * this.mass && this.k.verletzen(_f.subVectors(f, _c).setY(0.2).normalize(), 24)) { A.getroffen = true; this.k.ton.wucht(); } } }
      if (steckt && !A.da) { A.da = true; z.setzen('an'); this.k.wandGriff(this, o); } if (steckt) this.k.wandWackeln(this, o, A.t - A.von, dt);
      if (!steckt && A.da && !A.los) { A.los = true; z.setzen('aus'); A.mahl = this.k.fressen.beginnen(this, A.c); }
      if (A.mahl && this.k.fressen.schritt(A.mahl, A.t) && !A.satt) { A.satt = true; const heil = this.kerben > 0 && !this.satt; if (heil) { this.kerben--; this.satt = true; } this.k.geheilt(this, heil); }
      if (A.t >= A.c.dauer) this.ernteT = 4 + Math.random() * 2.5;
    }
    else if (A.art === 'wurf') this.k.teile?.wurf(this, A, dt);
    else if (A.art === 'schutz') { const z = this.zone('Nacken'); if (A.t > 0.4 && A.t < A.c.dauer - 0.45) { if (z.zustand === 'an') z.setzen('aus'); } else if (A.t > A.c.dauer - 0.45 && z.zustand === 'aus' && !(this.nackenZu > 0)) z.setzen('an'); }
    else if (A.art === 'mahl') {
      // Bis zum Griff rückt er sich zurecht, die Hand geht dorthin, wo der Mensch liegt
      const { b, m } = A, g = m.c.opfer?.[0]?.greift ?? A.c.fressen[0]; if (A.t < g) { const x = b.p.x - this.p.x, z = b.p.z - this.p.z, l = Math.hypot(x, z) || 1, u = 1 - Math.exp(-dt * 3.2); this.p.x += x / l * (l - m.reich) * u; this.p.z += z / l * (l - m.reich) * u; this.gier += winkel(Math.atan2(x, z) - m.quer - this.gier) * u; }
      this.M.zielBlick(A.t < g ? b.p : null); this.arm(dt, A.t > g - 0.55 && A.t < g + 0.06 && m.hand.y < 4 ? 0.75 : 0, A.c.hand || 'R', _d.copy(b ? b.p : this.p).setY(0.7)); this.k.fressen.schritt(A.mahl, A.t);
    }
    else if (A.art === 'sprung') {
      // Er springt dorthin, wo man beim Absprung war. Trifft er nicht, liegt er einen Moment da
      if (A.t >= A.von && !A.los) { A.los = true; A.a = this.p.clone(); const z = f.clone().setY(0).addScaledVector(this.k.tempo3, 0.25).setY(0), r = z.clone().sub(this.ort), l = r.length(), dd = z.clone().sub(this.p); if (l > this.raum) z.copy(this.ort).addScaledVector(r, this.raum / l); if (dd.length() > 44) z.copy(this.p).addScaledVector(dd.normalize(), 44); A.b = this.frei(z); A.h = Math.min(26, Math.max(8, f.y * 0.8)); this.k.ton.wucht(); this.k.beben(this.p.clone(), 1); }
      if (A.los && !A.da) { const u = klemm((A.t - A.von) / Math.max(0.1, A.bis - A.von)); this.p.lerpVectors(A.a, A.b, u); this.p.y = 4 * A.h * u * (1 - u);
        if (!A.getroffen && this.naehe(f, _f) < 0.9) { A.getroffen = true; this.k.verletzen(_f.clone(), 22); }
        if (u >= 1) { A.da = true; this.p.y = 0; this.k.schockwelle(this.p.clone(), 16, 1); if (!A.getroffen) { this.taumeln(8); return; } } }
    }
    if (A.t >= A.c.dauer) { this.p.y = 0; this.ende(); }
  }

  // Punkt aus den Stämmen heraus schieben
  frei(z) { for (let i = 0; i < 3; i++) for (const b of this.k.staemme) { const x = z.x - b.x, y = z.z - b.z, l = Math.hypot(x, y) || 1, m = b.r + 8 * this.mass; if (l < m) { z.x += x / l * (m - l); z.z += y / l * (m - l); } } return z; }

  // ---------- Treffer ----------
  // wucht in m/s. Gibt 'kerbe' | 'knie' | 'kniefall' | 'tod' | 'abprall' zurück
  treffer(zone, wucht) {
    this.ablassen(6);
    if (zone.name === 'Nacken') {
      if (wucht < this.schwelle) return 'abprall';
      this.offen = null; this.kerben++; this.ernteT = 4 + Math.random() * 2.5;                // jeder Schnitt genau eine Kerbe: drei Anläufe, dann fällt er
      if (this.kerben >= this.kerbenVoll) { this.sterben(); return 'tod'; }
      if (!this.kniet) { this.angriff = null; this.arm(1, 0); this.zustand = 'fest'; this.nacken(false); this.zeige('Treffer', { neu: true, blende: 0.08, beiEnde: () => { if (this.gelenke) for (const n of this.paar) this.zone(n).setzen('aus'); if (this.zustand === 'fest' && this.lebt) { this.zustand = 'ruhe'; if (this.zugenaeht && this.kerben >= this.kerbenVoll - 1) this.aufreissen(); else if (this.M.hat('Nacken_Schutz')) this.beginnen('Nacken_Schutz', { art: 'schutz' }); else this.ende(0.6); } } }); }   // danach hält er die Hand davor
      else { this.nacken(false); this.taumelT = 0.7; }          // er bäumt sich auf und schüttelt einen ab
      return 'kerbe';
    }
    zone.setzen('zerschlagen');
    if (this.gelenke) {
      // Die Hand hängt nur noch an den Fäden, sie reißt sich los und dabei die Haube vom Nacken. Danach zieht sie beides wieder zu
      const n = 'Gelenk_ab_' + zone.name.slice(-1); this.angriff = null; this.arm(1, 0); for (const s of 'LR') this.M.zielArm(s, this.p, 0); this.M.zielBlick(null); this.zustand = 'fest'; this.nackenZu = 1e9; this.offen = this.M.daten(n).offen;
      this.zeige(n, { neu: true, blende: 0.12, beiEnde: () => { if (this.zustand !== 'fest' || !this.lebt) return; this.offen = null; this.nacken(false); zone.setzen('aus'); this.zustand = 'ruhe'; this.ernteT = 4 + Math.random() * 2.5; this.ende(0.5); } }); return 'gelenk';
    }
    if (this.straenge) {
      // Er bäumt sich auf und sinkt auf ein Knie. So lange, wie der Clip sagt, liegt der Nacken frei; an die anderen Stränge kommt man dabei nicht
      const n = 'Strang_ab_' + zone.name.slice(-1); this.angriff = null; this.arm(1, 0); this.zustand = 'fest'; this.nackenZu = 1e9; for (const q of this.paar) if (this.zone(q).zustand === 'an') this.zone(q).setzen('aus'); this.offen = this.M.daten(n)?.offen || [0.4, 6];
      this.k.teile?.kappen(zone.name); this.k.strangAb(); this.zeige(n, { neu: true, blende: 0.1, beiEnde: () => { if (this.zustand !== 'fest' || !this.lebt) return; this.offen = null; this.nacken(this.blind); this.zustand = 'ruhe'; this.ende(0.4); } }); return this.blind ? 'frei' : 'strang';
    }
    if (this.masken) {
      // Er schlägt die Hände vors zerbrochene Gesicht und lässt den Nacken so lange frei, wie es der Clip sagt
      const n = 'Gesicht_' + zone.name.slice(-1); this.angriff = null; this.arm(1, 0); this.zustand = 'fest'; this.nackenZu = 1e9; const o = this.paar.find(q => this.zone(q).zustand === 'an'); if (o) this.zone(o).setzen('aus');   // das andere Gesicht dreht er dabei weg: zwei in einem Zug gibt es nicht
      this.offen = this.M.daten(n).offen;
      this.zeige(n, { neu: true, blende: 0.1, beiEnde: () => { if (this.zustand !== 'fest' || !this.lebt) return; this.offen = null; this.nacken(this.blind); this.zustand = 'ruhe'; this.ende(0.4); } }); return this.blind ? 'blind' : 'maske';
    }
    const o = this.zone(zone.name === 'Knie_L' ? 'Knie_R' : 'Knie_L');
    if (o.zustand !== 'zerschlagen') {
      // Er zieht das andere Bein weg und schlägt zurück: zwei Knie in einem Zug gibt es nicht
      o.setzen('aus'); this.nacken(true); this.knieT = 3.2 / this.tempo0; this.angriff = null; this.arm(1, 0); this.zustand = 'fest';
      this.zeige('Treffer', { neu: true, blende: 0.08, tempo: 1.5, beiEnde: () => { if (this.zustand === 'fest' && this.lebt) { this.zustand = 'ruhe'; this.ende(0.05); } } }); return 'knie';
    }
    this.taumeln(); return 'kniefall';
  }
  // Der Bruder hält es nicht mehr aus und reißt sich die Fäden aus dem Mund. Ab jetzt hat auch er Hunger
  aufreissen() { this.zugenaeht = false; this.zustand = 'fest'; this.offen = null; this.nackenZu = 17; this.zone('Nacken').setzen('aus'); this.k.mundAuf(this); this.zeige('Naht_auf', { neu: true, blende: 0.25, beiEnde: () => { if (this.zustand !== 'fest' || !this.lebt) return; this.jaegt = true; this.mahlT = 0; this.zustand = 'ruhe'; this.ende(1.5); } }); }
  taumeln(dauer = 8.5) { this.p.y = 0; this.arm(1, 0); this.angriff = null; this.knieT = 0; this.zustand = 'taumel'; this.taumelT = dauer; this.v = 0; this.nacken(true); this.zeige('Taumeln_Start', { neu: true, blende: 0.15, beiEnde: () => { if (this.zustand === 'taumel') this.zeige('Taumeln', { blende: 0.15 }); } }); }
  aufstehen() { this.zustand = 'fest'; this.zeige('Taumeln_Ende', { neu: true, blende: 0.2, beiEnde: () => { if (!this.lebt) return; if (!this.masken) for (const n of this.paar) this.zone(n).setzen('an'); if (this.name !== 'vier') this.k.schockwelle(this.p.clone().setY(0), 20 * this.mass); this.zeige('Droehnen', { neu: true, beiEnde: () => { if (this.lebt) { this.zustand = 'ruhe'; this.ende(0.4); } } }); } }); }
  sterben() { this.ablassen(0); this.lebt = false; this.angriff = null; this.p.y = 0; this.zustand = 'tot'; this.arm(1, 0); this.M.zielBlick(null); for (const n of [...this.paar, 'Nacken']) if (n === 'Nacken' || this.zone(n).zustand !== 'zerschlagen') this.zone(n).setzen(n === 'Nacken' ? 'zerschlagen' : 'aus'); }
  fallen(beiEnde) { this.M.kopflicht(0); this.zeige('Tod', { neu: true, blende: 0.5, beiEnde }); }
  // Figur hat sich aus der Faust geschnitten oder wurde zerdrückt
  oeffnen(frei) { this.gegriffen = false; this.zeige(frei ? 'Loslassen_R' : 'Zerdruecken_R', { neu: true, blende: 0.1, beiEnde: () => { if (this.lebt) { this.zustand = 'ruhe'; this.ende(frei ? 1.3 : 1.8); } } }); }
  aufwachen(beiEnde, tempo = 1.25) { this.zustand = 'fest'; this.zeige('Auftritt', { neu: true, blende: 0, tempo, beiEnde: () => { if (this.zustand === 'fest') { this.zustand = 'ruhe'; this.ende(0.8); } beiEnde?.(); } }); }
  wach(frisst = false) { for (const n of ['Nacken', ...this.paar]) this.zone(n).setzen(n.startsWith('Gelenk') ? 'aus' : 'an'); this.decken(); this.seh.copy(this.k.brust); this.zustand = 'ruhe'; if (!frisst) this.ende(1.6); }
  // Die Szene endet mitten im Mahl: er frisst weiter und achtet noch nicht auf einen
  weiterfressen(m, q) { const c = m.c; q.laut = 0; this.clip = m.name; this.angriff = { name: m.name, c, tempo: 1, art: 'mahl', b: q.opfer[0].b, m, mahl: q, t: this.clipT, von: c.fressen[0], bis: c.fressen[2], getroffen: false, ziel: this.k.brust.clone() }; this.mahlT = c.dauer + 13; }
}
