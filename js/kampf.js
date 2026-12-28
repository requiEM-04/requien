// Der Kampf gegen ein Requiem: Klingen, Hieb mit Zielhilfe, Herzen, Szenen, Ablauf. start.js ruft vor (vor der Steuerung),
// nach (nach der Physik) und bild (je Bild). Seile und Gas: zweiseil.js, der Riese selbst: gegner.js.
// Regie-Blatt:
// - Der eine Moment: mit vollem Schwung von hinten an den Nacken, die Zeit dehnt sich, beide Klingen ziehen durch, er fällt.
// - Ein Hieb zieht die Figur die letzten Meter zum Ziel (Daumen zielen grob), aber nur Tempo schneidet: die Wucht ist das
//   Tempo beim Druck auf die Taste. Zu langsam prallt am stehenden Riesen ab.
// - Treffer: Bild steht kurz, dann Zeitlupe, der Schnitt reißt auf und spritzt (blut.js), die Wunde bleibt am Körper offen (wunden.js), die
//   Figur springt weg und hat gleich wieder Raum zum Schwingen. Blut klebt an Klingen, Mantel, Boden und kurz am Bildrand.
import * as T from 'drei';
import { Gegner } from './gegner.js?v=r0.7';
import { Riese } from './riese.js?v=r0.7';
import { Kampfton } from './kampfton.js?v=r0.7';
import { Kampfanzeige } from './kampfanzeige.js?v=r0.7';
import { fliegen, umlenken } from './zweiseil.js?v=r0.7';
import { PALETTE } from './farben.js?v=r0.7';
import { standMerken } from './stand.js?v=r0.7';
import { NAMEN, SAETZE, VORSPANN } from './namen.js?v=r0.7';
import { RUHE } from './ruhe.js?v=r0.7';
import { lenken } from './lenken.js?v=r0.7';
import { ruetteln } from './pad.js?v=r0.7';
import { art, SICHT } from './geraet.js?v=r0.7';
import { WELT, toon } from './stoffe.js?v=r0.7';
import { Blut } from './blut.js?v=r0.7';
import { Fressen } from './fressen.js?v=r0.7';
import { Bewohner } from './bewohner.js?v=r0.7';
import { ETAPPEN, LETZTE, GEGNER, ersteEtappe } from './etappen.js?v=r0.7';
import { Klingen } from './klingen.js?v=r0.7';
import { auftritt } from './auftritt.js?v=r0.7';

const RAND = 238, DECKE = 64, HERZEN = 4, SCHON = 1.6;   // m um die Mitte, m Höhe, Herzen, s unverwundbar nach einem Treffer
const HIEB = ['Hieb', 'KeyE', 'KeyF'], farbe = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const F = { schwach: farbe(PALETTE.schwach[0]), eis: farbe(PALETTE.wolke[0]), weiss: [1, 1, 1], holz: farbe(PALETTE.rinde[1]), staub: farbe(PALETTE.erde[0]), glut: farbe(PALETTE.lampe[0]), maske: farbe(PALETTE.maske[1]) };
const BODEN = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2), Z = new T.Vector3(0, 0, 1), zuf = (a, b) => a + Math.random() * (b - a), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), winkel = a => Math.atan2(Math.sin(a), Math.cos(a)), weich = u => u * u * (3 - 2 * u);

export class Kampf {
  constructor(o) {
    Object.assign(this, o); this.S = o.steuerung; this.ton = new Kampfton(); this.uhr = 0; this.brust = new T.Vector3(); this.tempo3 = new T.Vector3(); this.phase = 'ruhe'; this.herzen = HERZEN; this.schonT = 0; this.zeitlupe = null; this.wellen = []; this.regie = null; this.hieb = null; this.hiebKalt = 0; this.beben0 = 0;
    this._a = new T.Vector3(); this._b = new T.Vector3(); this._n = new T.Vector3(); this._v = new T.Vector3(); this._w1 = new T.Vector3(); this._w2 = new T.Vector3(); this.bereitT = 0;
    this.kam.zoom = 1.32; this.haken.held = this.held; this.haken.stege = this.ort.stege; this.haken.staemme = this.staemme.filter(b => Math.hypot(b.x, b.z) < RAND + 14);
  }
  async laden(loader) {
    // Nur wer in dieser Welt vorkommt, wird geladen
    const hier = this.ort.welt; this.ortSzenen = this.ort.szenen || null; this.riesen = {}; for (const id of ETAPPEN.filter(e => e.welt === hier).flatMap(e => e.gegner || [])) {
      const o = GEGNER[id], art = o.art || id, mass = o.hoch / 26, groesse = o.hoch / o.modell, m = await new Riese(art).laden(loader, { groesse }); m.gruppe.traverse(n => { if (n.isMesh) n.frustumCulled = false; }); this.szene.add(m.gruppe);
      this.riesen[id] = new Gegner(this, m, { ...o, mass, groesse, name: art, id, ort: this.ort.ORTE[o.ort].clone().add(new T.Vector3(o.ab?.[0] || 0, 0, o.ab?.[1] || 0)) });
    }
    this.G = Object.values(this.riesen)[0]; this.trupp = [this.G]; this.nah = this.G; this.sinken = []; this.uebung = this.ort.uebung.map(u => ({ ...u, name: 'Uebung', r: 1.9, zustand: 'an', setzen(z) { this.zustand = z; this.netz.visible = z === 'an'; } }));
    this.leute = this.ort.leute.map(([x, y, z, g], i) => { const f = this.held.klon({ zivil: true, stoff: rolle => toon(({ rost: ['metall', 'laub', 'stein3'], leinen: ['holz', 'stein2', 'leinen'], kohle: ['leder', 'kohle', 'rinde'] })[rolle]?.[i % 3] || rolle, { figur: true, ton: true, sauber: true }) }); f.huelle.position.set(x, y, z); f.huelle.rotation.y = g; this.szene.add(f.huelle); f.bild(0.016, { tempo: 0, amBoden: true, steigt: false }); return f; }); this.fressen = new Fressen(this); this.bewohner = new Bewohner(this);
    this.ortSzenen?.bauen(this);
    this.blut = new Blut(this.szene, { stege: this.ort.stege, fx: this.fx }); this.blut.welt(this.szene, this.ort.flecken); for (const q of this.ort.tropfen || []) this.blut.stelle(...q);
    this.schattenBauen(); this.klingen = new Klingen(this.szene, this.held); this.anzeige = new Kampfanzeige(this);
    this.kam.regie = (dt, k) => this.szeneBild(dt, k);
    addEventListener('pointerdown', () => { this.tipp = true; }, true); addEventListener('keydown', e => { if (!e.repeat) this.tipp = true; }, true);
    this.etappe = ersteEtappe(); this.gesehenVorspann = this.etappe > 0 && ETAPPEN[this.etappe - 1].welt === hier; this.neu(); return this;
  }
  // Der Weltschatten steht fest, darum liegen unter dem Riesen eigene dunkle Flecken: Füße, Hände, Rumpf
  schattenBauen() {
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), { uv, vec2, smoothstep, color, float } = T.TSL, d = uv().sub(vec2(0.5)).length();
    m.colorNode = color(PALETTE.erde[2]).mul(0.5); m.opacityNode = float(1).sub(smoothstep(0.4, 0.5, d)).mul(0.5); m.polygonOffset = true; m.polygonOffsetFactor = -4; const g = new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
    const viele = Math.max(...ETAPPEN.filter(e => this.riesen[e.gegner?.[0]]).map(e => e.gegner.length));
    this.schatten = Array.from({ length: viele }, (_, nr) => [['Becken', 5.5], ['Ballen_L', 2.4], ['Ballen_R', 2.4], ['Faust_L', 1.9], ['Faust_R', 1.9]].map(([n, r]) => ({ n, r, nr }))).flat().map((u, i) => { const o = new T.Mesh(g, m); o.userData = u; o.renderOrder = 1; o.position.y = 0.05 + i * 0.012; o.frustumCulled = false; this.szene.add(o); return o; });
  }
  schattenBild() { for (const o of this.schatten) { const { n, r, nr } = o.userData, G = this.trupp[nr]; o.visible = !!G && G.M.gruppe.visible; if (!o.visible) continue; const p = G.M.punkt(n, this._a), f = klemm(1.15 - p.y / (34 * G.mass), 0.35, 1.1); o.position.x = p.x; o.position.z = p.z; o.scale.setScalar(r * G.mass * f); } }
  get angreifbar() { return this.phase === 'kampf' && this.schonT < 0.9 && !this.griffT; }
  get E() { return ETAPPEN[this.etappe]; }
  // An den Haltepunkt der Etappe: am Anfang, mit T und nach einer Niederlage
  neu() {
    const E = this.E, O = this.ort.ORTE[E.start]; this.fressen.leer(); this.phase = 'weg'; this.heldWeg = this.endet = false; this.herzen = HERZEN; this.uhr = 0; this.schonT = 1; this.griffT = 0; this.hieb = null; this.zeitlupe = null; this.wellen.length = 0; this.S.lenker = null; this.regie = null; this.haken.an = true; this.haken.gas = 1; this.sinken.length = 0;
    this.haken.alleLoesen(); this.S.zurueck(O.p, O.blick + Math.PI); this.kam.gier = O.blick; this.kam.nick = -0.08; document.body.classList.remove('szene');
    // wer schon erlöst ist, liegt nicht mehr da; wer noch kommt, schläft
    ETAPPEN.forEach((e, i) => { for (const q of e.gegner || []) { const G = this.riesen[q]; if (!G) continue; G.neu(false); G.M.wunden?.heilen(); if (i < this.etappe) { G.lebt = false; G.M.gruppe.visible = false; } } });
    for (const u of this.uebung) u.setzen(this.ortSzenen && !E.uebung ? 'aus' : 'an'); this.leuteVon = null; this.bewohner.leer(); this.antreten(); this.anzeige.neu(); this.beginn(); this.blut.strahlen.length = 0; WELT.blutig.value = Math.min(WELT.blutig.value, 0.35);
  }
  // Wer in dieser Etappe dran ist (in der ersten schon der Nächste, er liegt im Bild). G = der, um den es gerade geht
  antreten() { this.trupp = (this.E.gegner || ETAPPEN[this.etappe + 1].gegner).map(q => this.riesen[q]); this.G = this.trupp[0]; const e = this.E.gegner ? this.E : ETAPPEN[this.etappe + 1]; if (this.leuteVon !== e.id) { this.leuteVon = e.id; this.bewohner.stellen(this.trupp, e.leute || 0); } }
  // Mehrere zugleich: G ist, wer am nächsten steht; der bisherige behält einen Vorsprung, damit Blick und Marke nicht springen
  wechseln() {
    if (this.phase !== 'kampf' || this.regie || this.griffT || this.hieb || this.zeitlupe) return; let best = null, w = 1e9;
    for (const g of this.trupp) { if (!g.lebt) continue; const d = Math.hypot(g.p.x - this.S.fuss.x, g.p.z - this.S.fuss.z) - (g === this.G ? 14 : 0) - (g.zone('Nacken').zustand === 'an' ? 4 : 0); if (d < w) { w = d; best = g; } }
    if (best && best !== this.G) this.G = best;
  }
  // Neue Etappe: Satz und Ziel. Der Satz kommt je Besuch nur einmal
  beginn() { const E = this.E; this.gesagt ||= {}; if (!this.gesagt[E.id]) { this.gesagt[E.id] = true; this.anzeige.sagen(NAMEN.alte, SAETZE[E.id].beginn, E.uebung ? 0.4 : 1.2); } }
  weiter() { this.etappe++; standMerken(this.etappe); this.herzen = HERZEN; this.phase = 'weg'; this.antreten(); this.anzeige.neu(); if (!this.ortSzenen?.kommt?.(this)) this.beginn(); }
  // Wohin es geht (Marke in kampfanzeige.js)
  get wohin() { if (this.phase === 'kampf' && this.G.ernte) return this.G.ernte.loch; if (this.phase !== 'weg') return null; const m = this.E.uebung ? this.uebung.find(u => u.zustand === 'an' && (this.ortSzenen || u.p.z < this.S.fuss.z + 4)) : null; if (m) return m.p; return this.E.gegner ? this._w1.copy(this.G.ort).setY(20 * this.G.mass + 4) : this._w1.copy(this.ort.ORTE[ETAPPEN[this.etappe + 1].start].p).setY(this.ort.STEG + 3); }

  // ---------- je Schritt ----------
  vor(dt) {
    const S = this.S, e = this.eingabe, spielt = e.gefangen;
    this.brust.copy(S.fuss); this.brust.y += 1.05; this.tempo3.set(S.v.x, S.vy, S.v.z);
    if (!spielt && !this.immer) return;
    this.zeitT = (this.zeitT || 0) + dt; this.schonT = Math.max(0, this.schonT - dt); this.hiebKalt = Math.max(0, this.hiebKalt - dt); if (this.phase === 'kampf') this.uhr += dt;
    this.wechseln(); for (const g of this.trupp) if (g.M.gruppe.visible) g.schritt(dt);
    this.nah = this.G; { let d0 = 1e9; this.restT = (this.restT || 0) + 1; for (const g of Object.values(this.riesen)) { const d = Math.hypot(g.p.x - S.fuss.x, g.p.z - S.fuss.z), fremd = g.lebt && !this.trupp.includes(g); if (fremd && g.spaeter) { g.M.gruppe.visible = false; continue; } if (fremd || (g.lebt && this.phase === 'weg')) g.M.gruppe.visible = !!this.regie || d < 185;   // dahinter ist nur noch Dunst
      if (fremd && d < 170 && this.restT % 3 === 0) g.schritt(dt * 3); if (g.lebt && d - g.mass * 20 < d0) { d0 = d - g.mass * 20; this.nah = g; } } }
    for (let i = this.sinken.length - 1; i >= 0; i--) { const q = this.sinken[i]; q.t += dt; q.g.p.y = -Math.max(0, q.t - 1) * 1.1 * Math.max(0.4, q.g.mass); if (q.t > 9) { q.g.M.gruppe.visible = false; q.g.p.y = 0; this.sinken.splice(i, 1); } }
    if (e.neu('KeyR')) this.touch.hinsehen = true;
    const taste = HIEB.some(c => e.neu(c));
    if (this.phase === 'weg' && !this.regie) {
      if (!this.gesehenVorspann) { this.gesehenVorspann = true; if (this.ortSzenen) this.ortSzenen.ankunft(this); else this.vorspann(); }
      else if (this.E.gegner) { const d = Math.hypot(S.fuss.x - this.G.p.x, S.fuss.z - this.G.p.z); if (d < this.E.wach) this.auftritt(); }
      else { const { x: zx, z: zz } = this.ort.ziel || { x: 0, z: 112 }, l = Math.hypot(S.fuss.x - zx, S.fuss.z - zz), geuebt = this.uebung.every(u => u.zustand !== 'an'); if ((!this.ortSzenen || geuebt) && (S.amBoden ? S.fuss.y > this.ort.STEG - 2 && l < (this.ort.kreis || 18) : geuebt && S.fuss.y > this.ort.STEG - 8 && l < 24)) this.ausblick(); }   // mit scharfen Klingen reicht dicht vorbeifliegen
    }
    if (this.E.id === 'weg' && this.phase === 'weg' && !this.regie && !this.gesagt.masken && this.haken.haengt && S.fuss.z < 184) { this.gesagt.masken = true; this.anzeige.sagen(NAMEN.alte, [SAETZE.weg.masken], 0.8); }
    if (this.phase === 'frei' && this.etappe < LETZTE && (this.freiT -= dt) <= 0) this.weiter();
    if (this.griffT) this.imGriff(dt, taste);
    else if (taste && !this.regie && this.phase !== 'verloren' && this.phase !== 'tod') this.wunschT = art() === 'maus' ? 0.3 : 0.75;
    this.wunschT = Math.max(0, (this.wunschT || 0) - dt); if (this.wunschT > 0 && this.hiebKalt <= 0 && !this.hieb && !this.griffT && !this.regie) {
      // zu früh gedrückt: warten, bis die Stelle in Reichweite kommt, solange man darauf zufliegt; erst danach geht der Schlag ins Leere
      const z = this.zielen(), gleich = !z && this.wunschT > dt * 1.5 && !S.amBoden && this.naht(); if (!gleich) this.schlagen();
    }
    this.haken.kampf = this.phase === 'kampf'; this.haken.hoehe = this.phase === 'kampf' ? this.E.flug : this.ort.STEG + (this.E.uebung ? 7 : 3);
    if (this.phase === 'verloren' && (this.endeT -= dt) <= 0) this.neu();
    this.wellenSchritt(dt);
    // Rand des Waldes: der Flug biegt sich zurück zur Mitte, der Blick geht mit
    const l = Math.hypot(S.fuss.x, S.fuss.z);
    if (l > RAND) {
      const x = -S.fuss.x / l, z = -S.fuss.z / l, k = klemm((l - RAND) / 25, 0.25, 1);
      if (S.v.x * x + S.v.z * z < 0.5 * Math.hypot(S.v.x, S.v.z)) { lenken(S.v, x, z, 4.2 * k, dt); this.kam.hinsehen(dt, S.fuss, this._a.set(0, S.fuss.y, 0), k, { hoch: false }); }
      S.v.x += x * (l - RAND) * 1.5 * dt; S.v.z += z * (l - RAND) * 1.5 * dt;
    }
    // weiche Decke: über dem Kopf des Riesen wird jeder Aufstieg müde, der Kampf bleibt auf seiner Höhe
    { const decke = this.E.decke || DECKE; if (!S.amBoden && S.vy > 0 && S.fuss.y > decke) S.vy = Math.max(0, S.vy - (S.fuss.y - decke) * 1.6 * dt); }
    if (!S.amBoden && !S.haken && !S.lenker) umlenken(S.v, S.fuss, this.staemme, dt);
    // am Körper des Riesen gleitet man ab, statt durch ihn zu fliegen
    if (!S.lenker) { const n = this._n, d = this.nah.naehe(this.brust, n) - 0.55; if (d < 0.25) { const v = this._v.set(S.v.x, S.vy, S.v.z), r = v.dot(n); if (r < 0) v.addScaledVector(n, -r); if (d < 0) v.addScaledVector(n, Math.min(9, -d * 14)); S.v.set(v.x, 0, v.z); S.vy = v.y; } }
  }
  nach(dt) {
    const S = this.S, h = this.haken;
    if (h.stoss) { this.ton.gas(); ruetteln(0.5, 0.4, 100); this.kam.stoss({ sicht: 6 }); this.schonT = Math.max(this.schonT, 0.36); this.gasRing(S.fuss, h.stossR); }
    if (h.gasAn) { if ((this.zischT = (this.zischT || 0) - dt) <= 0) { this.zischT = 0.075; this.ton.zischen(); } const v = this.tempo3; for (let i = 0; i < 2; i++) this.fx.ballen(S.fuss.x + zuf(-0.2, 0.2), S.fuss.y + 0.85, S.fuss.z + zuf(-0.2, 0.2), v.x * 0.55 + zuf(-1.4, 1.4), v.y * 0.5 - 2 + zuf(-1, 1), v.z * 0.55 + zuf(-1.4, 1.4), zuf(0.1, 0.2), zuf(0.22, 0.4), { a: 0.55, f: F.eis, wachs: 3.2, g: 0 }); }
    if (S.lenker || !this.nah.lebt) return;
    // steckt man doch im Körper: sanft hinausschieben
    this.brust.copy(S.fuss); this.brust.y += 1.05; const d = this.nah.naehe(this.brust, this._n) - 0.35; if (d < 0) { const p = S.kapsel.koerper.translation(), q = Math.min(0.5, -d); S.kapsel.koerper.setNextKinematicTranslation({ x: p.x + this._n.x * q, y: Math.max(S.kapsel.mitte + 0.02, p.y + this._n.y * q), z: p.z + this._n.z * q }); }
  }

  // ---------- Hieb ----------
  // Beste Schwachstelle vor der Kamera oder dicht neben einem; der Nacken nur von hinten oder oben
  get ziele() { return this.phase !== 'kampf' ? (this.E.uebung ? this.uebung.map(z => [z, null]) : []) : this.trupp.flatMap(G => G.lebt ? G.schwachstellen.map(n => [G.zone(n), G]) : []); }
  zielen() {
    if (this.griffT || this.regie) return null;
    const p = this.brust, k = this.kam.k, b = k.getWorldDirection(this._a), v = this.tempo3.length(), weit = 17 + v * 0.35; let best = null, wert = 1e9; this.zielG = null;
    for (const [z, G] of this.ziele) {
      const n = z.name; if (z.zustand !== 'an') continue; const r = this._b.subVectors(z.p, p), l = r.length(); if (l > weit) continue;
      if (n === 'Nacken' && !G.kniet && G.vonOben) { if (r.y > 2) continue; }      // offener Hals: nur wer darüber ist, kommt hinein
      else if (n === 'Nacken' && !G.kniet && !G.gelenke) { const s = Math.sin(G.gier), c = Math.cos(G.gier); if (-(r.x * s + r.z * c) > 1.5 * G.mass && r.y > -3 * G.mass) continue; }
      const w = r.divideScalar(Math.max(0.01, l)).dot(b); if (w < 0.42 && l > 7) continue; const g = l * (1.4 - w) * (n === 'Nacken' ? 0.75 : 1); if (g < wert) { wert = g; best = z; this.zielG = G; }
    }
    return best;
  }
  // Fliegt man gerade auf eine offene Schwachstelle zu?
  naht() { const v = this.tempo3; return this.ziele.some(([z]) => { if (z.zustand !== 'an') return false; const r = this._b.subVectors(z.p, this.brust), l = r.length(); return l < 55 && r.dot(v) > 0.55 * l * v.length(); }); }
  schlagen() {
    this.wunschT = 0; const S = this.S, z = this.zielen(), v = this.tempo3.length(); this.hiebKalt = 0.4; this.klingen.schlag(); this.ton.schlag(); ruetteln(0.1, 0.35, 60);
    if (!z) { if (!S.amBoden && !S.haken) { const b = this.kam.k.getWorldDirection(this._a); S.v.x += b.x * 4; S.v.z += b.z * 4; S.vy = Math.max(S.vy, -4) + 1.5; } return; }
    if (this.zielG) this.G = this.zielG;
    this.haken.alleLoesen(); this.hieb = { z, t: 0, wucht: v, v: Math.max(27, Math.min(46, v + 7)) }; S.lenker = dt => this.hiebFlug(dt); S.slide = S.dash = S.luftDash = null; S.wand = S.gleiten = S.klettern = null; S.kapsel.bodenfang(false); this.schonT = Math.max(this.schonT, 0.15);
  }
  hiebFlug(dt) {
    const S = this.S, H = this.hieb; if (!H) { S.lenker = null; return 0; } H.t += dt; const r = this._a.subVectors(H.z.p, this.brust), l = r.length();
    if (H.z.zustand !== 'an' || H.t > 1.1) { this.hieb = null; S.lenker = null; return this.tempo3.length(); }
    if (l < H.z.r + 1.5) { this.treffer(H); return 0; }
    // im Bogen um den Körper statt hindurch
    r.divideScalar(l); const n = this._n, d = this.G.naehe(this.brust, n, c => this._b.copy(c.a).lerp(c.b, 0.5).distanceTo(H.z.p) > 3.2); if (d < 2 && l > 4) { const q = r.dot(n); if (q < 0) r.addScaledVector(n, -q * (1 - Math.max(0, d) / 2)).normalize(); }
    const v = this._v.copy(this.tempo3).lerp(r.multiplyScalar(H.v), Math.min(1, 0.12 + H.t * 3)); umlenken(v, S.fuss, this.staemme, dt, 1); return fliegen(S, v, dt, Math.atan2(r.x, r.z));
  }
  treffer(H) {
    const S = this.S, z = H.z, uebt = z.name === 'Uebung', erg = uebt ? 'uebung' : this.G.treffer(z, H.wucht), stark = klemm((H.wucht - 14) / 22), p = z.p.clone(), weg = this._b.set(this.brust.x - z.p.x, 0, this.brust.z - z.p.z); if (weg.lengthSq() < 0.2) weg.set(-Math.sin(this.G.gier), 0, -Math.cos(this.G.gier)); weg.normalize();
    this.hieb = null; S.lenker = null; this.schonT = Math.max(this.schonT, 0.55); this.klingen.schlag(true); S.amBoden = false; S.kapsel.bodenfang(false); this.haken.gas = Math.min(1, this.haken.gas + 0.35);
    if (erg === 'abprall') { S.v.set(weg.x * 10, 0, weg.z * 10); S.vy = 7; this.ton.abprall(); this.funken(p, F.weiss, 12, 9); this.kam.stoss({ sicht: -2 }); ruetteln(0.6, 0.2, 90); this.anzeige.zeile('Zu langsam', 'Hol mehr Schwung'); return; }
    // vom Körper weg und hinauf: gleich wieder Platz für die Seile
    const tief = z.name !== 'Nacken'; S.v.set(weg.x * (tief ? 12 : 15), 0, weg.z * (tief ? 12 : 15)); S.vy = tief ? 15 : 12; S.schwebe = 0.8; if (erg === 'gelenk') { const g = this.G.gier, q = z.name.endsWith('L') ? 1 : -1; S.v.set(-Math.sin(g) * 13 + Math.cos(g) * 7 * q, 0, -Math.cos(g) * 13 - Math.sin(g) * 7 * q); S.vy = 20; S.schwebe = 1.1; this.haken.gas = 1; }   // von der Hand über die Schulter nach hinten: dort ist gleich der Nacken frei
    this.ton.treffer(stark); ruetteln(1, 0.8, 200); this.kam.stoss({ sicht: 8 + stark * 5 }); this.ruettle(0.5 + stark * 0.5); if (uebt) this.splittern(p, weg, stark); else this.aufreissen(z, p, weg, stark, erg);
    if (uebt) { z.setzen('aus'); this.zeitlupe = { t: 0, halt: 0.05, f: 0.3, dauer: 0.25 }; if (this.ortSzenen) this.ortSzenen.auf(this, z); else if (this.uebung.every(u => u.zustand !== 'an')) this.anzeige.zeile('Klingen scharf', 'Weiter zum Ausguck'); return; }
    if (erg === 'tod') { if (this.trupp.some(g => g.lebt)) this.einerFrei(); else this.tod(p); return; }
    const kerbe = erg === 'kerbe'; this.zeitlupe = { t: 0, halt: kerbe ? 0.1 : 0.07, f: 0.22, dauer: kerbe ? 0.55 : 0.3 };
    if (kerbe) { this.herzen = Math.min(HERZEN, this.herzen + 1); this.anzeige.kerbe(); if (this.G.masken) this.anzeige.zeile(this.G.blind ? 'Er ist blind' : 'Er faltet die Hände', this.G.blind ? 'Noch ein Schnitt' : 'Zerschlag die andere Maske'); else if (this.G.straenge) this.anzeige.zeile(this.G.blind ? 'Kein Strang hält ihn mehr' : 'Der Baum zieht ihn hoch', this.G.blind ? 'Noch ein Schnitt' : 'Kapp den nächsten Strang'); else if (this.G.gelenke) this.anzeige.zeile('Die Haube fällt zu', 'Warte, bis sie wieder in die Wand greift'); else if (this.G.knie) this.anzeige.zeile('Er schützt den Nacken', 'Brich ihm ein Knie'); else this.anzeige.zeile('Noch ein Schnitt', ''); this.brueller(this.G, 0.4); } else if (erg === 'kniefall') { this.zeitlupe.dauer = 0.6; this.anzeige.zeile('Er kniet', 'Jetzt der Nacken'); this.ton.knarren(1.1, 0.7); } else if (this.G.straenge) { this.zeitlupe.dauer = 0.7; this.brueller(this.G, 0.7); this.anzeige.zeile(erg === 'frei' ? 'Alle Stränge sind ab' : 'Der Strang ist ab', 'Der Nacken liegt frei'); } else if (erg === 'gelenk') { this.zeitlupe.dauer = 0.7; this.brueller(this.G, 0.8); this.anzeige.zeile('Die Haube reißt auf', 'Der Nacken liegt frei'); } else if (this.G.masken) { this.zeitlupe.dauer = 0.6; this.brueller(this.G, 0.7); this.anzeige.zeile(erg === 'blind' ? 'Er sieht dich nicht mehr' : 'Die Maske ist gebrochen', 'Der Nacken liegt frei'); } else this.anzeige.zeile('Ein Knie gebrochen', 'Der Nacken liegt frei');
  }

  // ---------- Riese trifft Figur ----------
  verletzen(dir, stoss, zahl = 1) {
    if (this.schonT > 0 || this.phase !== 'kampf') return false; const S = this.S;
    this.herzen -= zahl; this.schonT = SCHON; this.hieb = null; S.lenker = null; this.griffT = 0; this.haken.alleLoesen(); S.amBoden = false; S.kapsel.bodenfang(false);
    S.v.set(dir.x * stoss, 0, dir.z * stoss); S.vy = Math.max(8, Math.min(16, dir.y * stoss * 0.6 + 8)); this.ton.verletzt(); ruetteln(1, 1, 320); this.kam.stoss({ sicht: -6, delle: 0.2 }); this.ruettle(1.4); this.zeitlupe = { t: 0, halt: 0.07, f: 0.45, dauer: 0.3 }; this.anzeige.getroffen(); this.blut.schwall(this.brust, this._n.set(-dir.x, 0, -dir.z).normalize(), 0.3 + 0.25 * zahl, 0.4); this.besudeln(0.25); this.anzeige.spritzen(0.4 + 0.2 * zahl);
    if (this.herzen <= 0) this.verlieren(); return true;
  }
  greifen(g) { if (this.schonT > 0 || this.phase !== 'kampf') return false; this.G = g; this.griffT = 2.7; this.griffN = 0; this.hieb = null; this.haken.alleLoesen(); this.haken.an = false; this.S.lenker = dt => this.haengen(dt); this.ton.wucht(); this.ton.knarren(0.5, 1.4); ruetteln(0.9, 0.5, 260); this.ruettle(0.8); return true; }
  haengen(dt) { const S = this.S, p = this.G.M.punkt((this.G.clip === 'Zubeissen_R' || this.G.name === 'amme') && this.G.M.k('Beute_R') ? 'Beute_R' : 'Faust_R', this._a); p.y -= 1; const q = S.kapsel.koerper.translation(), y = p.y + S.kapsel.mitte, f = Math.min(1, dt * 16); S.kapsel.koerper.setNextKinematicTranslation({ x: q.x + (p.x - q.x) * f, y: q.y + (y - q.y) * f, z: q.z + (p.z - q.z) * f }); S.v.set(0, 0, 0); S.vy = 0; S.amBoden = false; S.kapsel.waende = []; S.tempoEcht = 0; S.blick += winkel(this.G.gier + Math.PI - S.blick) * f; return 0; }
  imGriff(dt, taste) {
    if (this.griffT > 50) return;   // er beißt schon zu (fressen.js)
    this.griffT -= dt; if (taste) { this.griffN++; this.klingen.schlag(); this.ton.treffer(0.2); this.ton.fleisch(0.3, 0.8); this.blut.schwall(this.brust, this._n.set(Math.sin(this.G.gier), 0, Math.cos(this.G.gier)), 0.1, 0.45); this.besudeln(0.08); this.ruettle(0.35); ruetteln(0.4, 0.5, 60); }
    const n = 5; this.anzeige.griff(this.griffN / n, this.griffT / 2.7); const los = this.griffN >= n; if (!los && this.griffT > 0) return;
    if (!los && this.G.zugenaeht) { const G = this.G; this.griffT = 0; this.S.lenker = null; this.haken.an = true; this.anzeige.griff(null); G.oeffnen(false); this.schonT = 0; this.verletzen(this.fressen.vorn(G, this._w2, 0.3), 20); return; }   // der Bruder kann nicht beißen: er drückt nur zu
    if (!los) { this.fressen.beissen(this.G); return; }
    this.griffT = 0; this.S.lenker = null; this.haken.an = true; this.anzeige.griff(null); this.G.oeffnen(los); const g = this.G.gier, x = Math.sin(g), z = Math.cos(g);
    this.S.v.set(x * 16, 0, z * 16); this.S.vy = 13; this.S.schwebe = 0.7; this.schonT = 1.2; this.haken.gas = 1; this.ton.treffer(0.7); { const h = this.G.zone('Hand_R'); if (h.knoten) this.aufreissen(h, this.brust.clone(), new T.Vector3(x, 0, z), 0.4, 'los'); } this.zeitlupe = { t: 0, halt: 0.05, f: 0.3, dauer: 0.35 };
  }
  schockwelle(p, r, st = 2) { this.bewohner.tritt(p, Math.min(6, r * 0.14)); this.wellen.push({ p, r, r0: 1, t: 0, traf: false }); this.beben(p, st); this.fx.ring(this._a.copy(p).setY(0.4), BODEN, 2, r, r / 26, { dicke: 0.1, a: 1.9, f: F.eis, glut: 0 }); this.fx.ring(this._a, BODEN, 1, r * 0.7, r / 30, { dicke: 0.18, a: 1.4, f: F.staub }); }
  wellenSchritt(dt) { for (let i = this.wellen.length - 1; i >= 0; i--) { const w = this.wellen[i]; w.t += dt; w.r0 = w.t * 26; const d = Math.hypot(this.S.fuss.x - w.p.x, this.S.fuss.z - w.p.z); if (!w.traf && this.S.fuss.y < 2.2 && d < w.r0 && d > w.r0 - 5) { w.traf = true; this.verletzen(this._n.set(this.S.fuss.x - w.p.x, 0, this.S.fuss.z - w.p.z).normalize().setY(0.5), 17); } if (w.r0 > w.r) this.wellen.splice(i, 1); } }
  // Die Amme an der Wand (gegner.js, ernte): sie geht hin, die Hand steckt fest, dann holt sie jemanden heraus
  geholt() { if (this.gesagt.ernte) return; this.gesagt.ernte = true; this.anzeige.sagen(NAMEN.alte, SAETZE.amme.ernte, 0.2); }
  wandGriff(g, o) { const p = o.loch, d = p.distanceTo(this.brust), nah = 1 / (1 + (d / 70) ** 2); this.ton.wucht(); this.ton.knarren(1.4, 0.55); this.ton.schrei(0.5 + 0.5 * nah); this.beben(this._w2.set(o.x, 0, o.z).clone(), 1.6); this.wandBruch(p, o.gier, 34); this.anzeige.zeile('Ihre Hand steckt fest', 'Schneid das Handgelenk auf'); ruetteln(0.7, 0.3, 200); }
  wandWackeln(g, o, t, dt) { if ((this.wackelT = (this.wackelT || 0) - dt) > 0) return; this.wackelT = 0.42; this.wandBruch(o.loch, o.gier, 7); if (Math.random() < 0.4) this.ton.knarren(0.3, 1.2); }
  wandBruch(p, gier, n) { const x = -Math.sin(gier), z = -Math.cos(gier); for (let i = 0; i < n; i++) { const s = zuf(2, 9); this.fx.keil(p.x + zuf(-4, 4), p.y + zuf(-3, 4), p.z + zuf(-1, 1), x * s + zuf(-4, 4), zuf(-1, 6), z * s + zuf(-4, 4), zuf(0.1, 0.26), zuf(0.5, 1.6), zuf(1.2, 2.4), { f: F.holz, glut: 0, g: 18, zieh: 0.4 }); if (i % 3 === 0) this.fx.ballen(p.x + zuf(-4, 4), p.y + zuf(-3, 3), p.z, x * zuf(1, 5), zuf(-1, 2), z * zuf(1, 5), zuf(1, 2.2), zuf(1, 2), { a: 0.45, f: F.staub, wachs: 2.4 }); } }
  // Ein Requiem hat sich einen Bewohner ausgesucht (gegner.js, jagen); wer es vorher schneidet, rettet ihn
  jagt() { if (this.gesagt.jagd) return; this.gesagt.jagd = true; this.anzeige.sagen(NAMEN.alte, SAETZE.mahl.jagd, 0.1); }
  gerettet() { this.herzen = Math.min(HERZEN, this.herzen + 1); this.anzeige.zeile('Gerettet', 'Er läuft'); this.ton.atem(0.8); }
  // Der Bruder reißt sich die Fäden aus dem Mund (gegner.js, aufreissen)
  mundAuf(g) { this.anzeige.zeile('Er hält es nicht mehr aus', 'Jetzt frisst er auch'); this.anzeige.sagen(NAMEN.alte, SAETZE.bruder.mund, 1.4); this.ton.reissen(1); this.blut.strahl({ wo: v => this.fressen.mund(g, v), hin: v => this.fressen.vorn(g, v, -0.4), m: g.mass, kraft: 0.9, dauer: 3.6, takt: 1.2, warte: (g.M.daten('Naht_auf')?.auf || 1.2) }); }
  strangAb() { if (this.gesagt.strang) return; this.gesagt.strang = true; this.anzeige.sagen(NAMEN.alte, SAETZE.bruder.erkannt, 2.2); }
  geheilt(g, wunde) { this.anzeige.zeile('Sie hat gefressen', wunde ? 'Eine Wunde schließt sich' : 'Beim nächsten Griff bist du schneller'); this.brueller(g, 0.4); }
  warnen(g, a) { this.anzeige.gefahr(a); if (a.art === 'griff') this.ruettle(0.2); }

  // ---------- Bild-Wucht ----------
  ruettle(x) { this.beben0 = Math.min(2.4, Math.max(this.beben0, x)); }
  beben(p, st) { const d = Math.hypot(p.x - this.brust.x, p.z - this.brust.z); this.ton.tritt(d / Math.max(0.6, st)); this.ruettle(st * 0.75 / (1 + (d / 40) ** 2)); if (st >= 1 && d < 60) ruetteln(0.7 * st / 2, 0.2, 160); const n = st > 1 ? 26 : st > 0.4 ? 12 : 6, q = Math.min(1, 0.3 + st * 0.7); for (let i = 0; i < n; i++) { const w = i / n * 6.283, s = zuf(5, 11) * (0.6 + st * 0.5); this.fx.ballen(p.x + Math.cos(w) * 1.6, 0.4, p.z + Math.sin(w) * 1.6, Math.cos(w) * s, zuf(1, 4) * st, Math.sin(w) * s, zuf(0.7, 1.4) * (0.7 + st * 0.4) * q, zuf(0.7, 1.3) * q, { a: 0.6 * q, f: F.staub, wachs: 1 + 1.4 * q }); } }
  luftzug(p, v) { const l = v.length(); if (l < 3) return; for (let i = 0; i < 14; i++) this.fx.linie(p.x + zuf(-3, 3), p.y + zuf(-3, 3), p.z + zuf(-3, 3), v.x / l, v.y / l, v.z / l, zuf(3, 7), zuf(0.03, 0.06), zuf(0.25, 0.45), 0.8); }
  brueller(g, st = 1) { this.ton.droehnen(1.2 + st * 1.4); this.ruettle(0.5 + st * 0.6); const p = g.M.punkt('Kopf', this._a), m = g.mass; for (let i = 0; i < 10; i++) { const w = zuf(0, 6.283); this.fx.ballen(p.x, p.y, p.z, Math.cos(w) * zuf(4, 11) * m, zuf(-2, 3), Math.sin(w) * zuf(4, 11) * m, zuf(0.8, 1.6) * m, zuf(0.7, 1.3), { a: 0.3, f: F.staub, wachs: 3, g: 1 }); } }
  funken(p, f, n, s0) { for (let i = 0; i < n; i++) { const w = zuf(0, 6.283), h = zuf(-0.5, 1), c = Math.sqrt(1 - Math.min(1, h * h)), s = zuf(0.4, 1) * s0; this.fx.keil(p.x, p.y, p.z, Math.cos(w) * c * s, h * s + 2, Math.sin(w) * c * s, zuf(0.04, 0.09), zuf(0.25, 0.6), zuf(0.25, 0.6), { f, glut: 0.9, g: 14, zieh: 1.2 }); } }
  // Übungsmasken und Särge: trockenes Holz
  splittern(p, n, st) {
    this.funken(p, F.weiss, 10, 20);
    for (let i = 0; i < 26; i++) { const s = zuf(4, 13); this.fx.keil(p.x + zuf(-0.7, 0.7), p.y + zuf(-0.5, 0.5), p.z + zuf(-0.7, 0.7), n.x * s + zuf(-5, 5), zuf(1, 10), n.z * s + zuf(-5, 5), zuf(0.09, 0.2), zuf(0.3, 0.8), zuf(0.7, 1.3), { f: F.holz, glut: 0, g: 20, zieh: 0.6 }); }
    for (let i = 0; i < 9; i++) this.fx.ballen(p.x, p.y, p.z, n.x * zuf(2, 8) + zuf(-3, 3), zuf(0, 5), n.z * zuf(2, 8) + zuf(-3, 3), zuf(0.35, 0.8), zuf(0.5, 1), { a: 0.5, f: F.staub, wachs: 2.4, g: -1 });
    if (!RUHE.sanft) this.anzeige.schnitt(p, st);
  }
  // Schnitt ins Fleisch: es spritzt weg, die Wunde bleibt offen und pumpt im Takt des Herzens weiter. erg wie in Gegner.treffer
  aufreissen(z, p, n, st, erg) {
    n = n.clone(); const G = this.G, m = G.mass, maske = z.name.startsWith('Maske'), tod = erg === 'tod', nacken = z.name === 'Nacken';
    this.blut.schwall(p, n, maske ? 0.25 : tod ? 1 : 0.35 + 0.5 * st, m); if (maske) for (let i = 0; i < 14; i++) this.fx.keil(p.x + zuf(-0.7, 0.7), p.y + zuf(-0.5, 0.5), p.z + zuf(-0.7, 0.7), n.x * zuf(4, 13) + zuf(-5, 5), zuf(1, 10), n.z * zuf(4, 13) + zuf(-5, 5), zuf(0.09, 0.2), zuf(0.3, 0.8), zuf(0.7, 1.3), { f: F.maske, glut: 0, g: 20, zieh: 0.6 });
    this.funken(p, F.schwach, 7, 13); G.M.wunden?.schlagen(z, tod ? 1.2 : maske ? 0.4 : 0.6); this.klingen.schlag(true, true); this.besudeln(tod ? 0.6 : 0.22 + 0.2 * st); this.anzeige.spritzen(tod ? 1 : 0.3 + 0.5 * st); this.ton.fleisch(tod ? 1 : 0.5 + 0.4 * st, m);
    const hin = v => v.set(0, nacken ? 0.45 : 0.15, nacken ? -1 : 0.2).transformDirection(z.knoten.matrixWorld).lerp(n, nacken ? 0.25 : 0.7).normalize(), wo = v => v.copy(z.p).addScaledVector(n, z.r * 0.5);
    this.blut.strahl({ wo, hin, m, kraft: tod ? 1.35 : nacken ? 0.8 : 0.5, dauer: tod ? 7 : nacken ? 4.5 : 3, warte: 0.05 }); if (tod) this.blut.strahl({ wo, hin: v => hin(v).addScaledVector(this._w2.set(0, 1, 0), 0.8).normalize(), m, kraft: 0.9, dauer: 4.2, takt: 1.6, warte: 0.25 });
    if (!RUHE.sanft) this.anzeige.schnitt(p, st);
  }
  besudeln(x) { WELT.blutig.value = Math.min(1, WELT.blutig.value + x * (RUHE.blut === 'wenig' ? 0.4 : 1)); this.nassT = 3.5; }
  gasRing(p, r) { const q = this._q ||= new T.Quaternion(); q.setFromUnitVectors(Z, r); for (let i = 0; i < 18; i++) this.fx.ballen(p.x, p.y + 0.8, p.z, -r.x * zuf(4, 12) + zuf(-2, 2), -r.y * zuf(4, 12) + zuf(-2, 2), -r.z * zuf(4, 12) + zuf(-2, 2), zuf(0.14, 0.3), zuf(0.3, 0.5), { a: 0.6, f: F.eis, wachs: 3, g: 0 }); }

  // ---------- Szenen ----------
  // Bahn: [Zeit, Lage, Blickziel, Sichtfeld, folgt] im Rahmen des Riesen (x quer, z nach vorn); feste = Rahmen einfrieren. folgt(v) = lebendes Blickziel in der Welt
  szeneAn(bahn, { dauer, ende, skipAb = 0.7, bild = null, still = true, welt = false, m = 1 }) {
    const G = this.G; if (m !== 1) bahn = bahn.map(([t, a, z, f, folgt]) => [t, a.map(q => q * m), z.map(q => q * m), f, folgt]);
    this.regie = { t: 0, bahn, dauer, ende, skipAb, bild, p: welt ? new T.Vector3() : G.p.clone().setY(0), g: welt ? 0 : G.gier, v: this.tempo3.clone() }; this.tipp = false; this.haken.alleLoesen(); this.haken.an = false; document.body.classList.add('szene'); this.anzeige.szene(true, skipAb < 90);
    if (still) { const steht = this.S.amBoden || this.phase === 'weg'; this.S.lenker = () => { this.S.amBoden = steht; this.S.ereignis = null; this.S.v.set(0, 0, 0); this.S.vy = 0; const p = this.S.kapsel.koerper.translation(); this.S.kapsel.koerper.setNextKinematicTranslation(p); this.S.tempoEcht = 0; return 0; }; }
  }
  szeneAus() { const R = this.regie; if (!R) return; this.regie = null; this.S.lenker = null; this.haken.an = true; this.zeitlupe = null; document.body.classList.remove('szene'); this.anzeige.szene(false); R.ende?.(); }
  szeneBild(dt, k) {
    const R = this.regie; if (!R || (!this.eingabe.gefangen && !this.immer)) return !!R; R.t += dt; R.bild?.(R.t, dt);
    if (this.tipp && R.t > R.skipAb) { this.tipp = false; R.skip = true; this.szeneAus(); return false; } this.tipp = false; if (R.t >= R.dauer) { this.szeneAus(); return false; }
    const B = R.bahn; let i = 0; while (i < B.length - 2 && R.t >= B[i + 1][0]) i++; const [t0, a0, z0, f0] = B[i], [t1, a1, z1, f1] = B[i + 1]; let u = klemm((R.t - t0) / Math.max(0.001, t1 - t0)); u = weich(u); const c = Math.cos(R.g), s = Math.sin(R.g);
    const w = (v, a, b) => { const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, z = a[2] + (b[2] - a[2]) * u; return v.set(R.p.x + x * c + z * s, y, R.p.z - x * s + z * c); };
    w(k.position, a0, a1); k.position.y = Math.max(k.position.y, 0.75); w(this._b, z0, z1); if (B[i][4]) { const p = B[i][4](this._b); if (R.nr !== i) { R.nr = i; (R.ziel ||= new T.Vector3()).copy(p); } else p.copy(R.ziel.lerp(p, 1 - Math.exp(-dt * 6))); } k.lookAt(this._b); const f = f0 + (f1 - f0) * u; if (Math.abs(k.fov - f) > 0.05) { k.fov = f; k.updateProjectionMatrix(); } return true;
  }
  // Vorspann: die Siedlung, die Beisetzungen, Omen beim Fressen, dann der Titel über der Figur. Die letzte Fahrt endet genau dort,
  // wo die Spielkamera steht. Jederzeit überspringbar
  vorspann() {
    const O = this.ort.ORTE.siedlung, a = O.p; this.anzeige.neu(); let titel = false; this.kam.gier = O.blick; this.kam.nick = -0.08;
    const s = Math.sin(O.blick), c = Math.cos(O.blick), ab = this.kam.sollAbstand, cn = Math.cos(0.08), hinter = [a.x + s * cn * ab + c * 0.55, a.y + 1.95 + Math.sin(0.08) * ab, a.z + c * cn * ab - s * 0.55], vorn = [hinter[0] - s * 40, hinter[1] - 40 * Math.tan(0.08), hinter[2] - c * 40];
    // Omen frisst: von vorn, auf Höhe der Brust, dann hinauf zum Mund
    const G = this.riesen.omen, m = G.mass, cg = Math.cos(G.gier) * m, sg = Math.sin(G.gier) * m, bei = (x, y, z) => [G.ort.x + x * cg + z * sg, y * m, G.ort.z - x * sg + z * cg];
    this.szeneAn([[0, [58, 86, 84], [2, 46, 178], 50], [4.8, [22, 60, 122], [-3, 47, 200], 46], [4.82, [36, 3.4, 18], [64, 9.6, 11], 50], [9.3, [43, 3, 15.5], [64, 8.4, 11], 46], [9.32, bei(17, 5, 26), bei(1, 13, 3), 54], [11.2, bei(10, 14, 17), bei(-0.5, 20, 2), 50], [13.4, bei(8, 17, 14), bei(0, 20.5, 3), 42],
      [13.42, [a.x - 1.35, a.y + 1.3, a.z - 1.75], [a.x + 0.2, a.y + 1.42, a.z], 34], [15.5, [a.x - 0.95, a.y + 1.52, a.z - 1.6], [a.x + 0.16, a.y + 1.47, a.z], 34], [15.52, [hinter[0] + s * 6, hinter[1] + 1.8, hinter[2] + c * 6], vorn, 50], [20.2, hinter, vorn, this.kam.grundSicht]], { welt: true, dauer: 20.2, skipAb: 0.5,
      bild: (t, dt) => { if (t > 9.32 && t < 13.42) this.fressen.zeigen(G, t, dt, 12); else if (t >= 13.42) this.fressen.schluss(); const z = VORSPANN.find(v => t >= v[0] && t < v[1]); this.anzeige.untertitel(z?.[2] || ''); if (!titel && t > 15.5) { titel = true; this.anzeige.logo(); } },
      ende: () => { this.fressen.schluss(); this.anzeige.untertitel(''); this.kam.gier = O.blick; this.kam.nick = -0.08; this.gesagt.weg = false; this.beginn(); } });
  }
  // Am Ausguck angekommen: ein Blick hinunter auf den Ersten, damit man weiß, wohin es geht
  ausblick() {
    if (this.ortSzenen) { this.ortSzenen.ausblick(this); return; }
    const S = this.S.fuss, G = this.riesen.schmal, p = this.ort.ORTE.ausguck.p, y = this.ort.STEG, x = G.ort.x - p.x, z = G.ort.z - p.z, l = Math.hypot(x, z), ux = x / l, uz = z / l, cg = Math.cos(G.gier) * G.mass, sg = Math.sin(G.gier) * G.mass, bei = (x, y, z) => [G.ort.x + x * cg + z * sg, y * G.mass, G.ort.z - x * sg + z * cg];
    this.phase = 'ausblick'; this.anzeige.still(); this.gesagt.schmal = true;
    this.szeneAn([[0, [S.x - ux * 7 + uz * 2, Math.max(S.y, y) + 3.4, S.z - uz * 7 - ux * 2], [G.ort.x, 14, G.ort.z], 52], [1.1, [S.x - ux * 5 + uz * 2, Math.max(S.y, y) + 3, S.z - uz * 5 - ux * 2], [G.ort.x, 11, G.ort.z], 46], [1.7, [S.x - ux * 4 + uz * 2, Math.max(S.y, y) + 2.8, S.z - uz * 4 - ux * 2], [G.ort.x, 8, G.ort.z], 40], [1.72, bei(-17, 10, -20), bei(0, 2.5, -13), 46], [4.8, bei(-13, 7.5, -20), bei(0, 2.5, -14.5), 42]], { welt: true, dauer: 4.8, skipAb: 0.5,
      bild: t => this.anzeige.untertitel(t > 0.5 ? SAETZE.weg.ausblick : ''),
      ende: () => { this.anzeige.untertitel(''); this.phase = 'weg'; this.weiter(); this.kam.gier = Math.atan2(-(G.ort.x - S.x), -(G.ort.z - S.z)); this.kam.nick = -0.12; this.anzeige.sagen(NAMEN.alte, SAETZE.schmal.beginn, 0.6); } });
  }
  // Einer von mehreren ist erlöst: kein großer Schnitt, der Kampf geht weiter. Der andere merkt es
  einerFrei() {
    const G = this.G, o = this.trupp.find(g => g.lebt); this.zeitlupe = { t: 0, halt: 0.14, f: 0.12, dauer: 0.9 }; this.herzen = Math.min(HERZEN, this.herzen + 1); G.fallen(); this.ton.knarren(1.6, 0.6); this.ton.erloest(); this.sinken.push({ g: G, t: -3 }); this.ausbluten(G, 2.4); this.anzeige.kerbe(); this.anzeige.zeile('Einer ist frei', 'Der andere hat es gespürt');
    o.trauer = 1; this.brueller(o, 0.7); this.G = o; this.schonT = Math.max(this.schonT, 1.2);
  }
  auftritt() { auftritt(this); }          // Aufwachen mit Kamerafahrt: auftritt.js
  // Der letzte Schnitt: Bild steht, die Kamera zieht um den Nacken, dann von unten, wie er fällt
  tod(p) {
    const G = this.G, zeit = this.uhr; this.phase = 'tod'; this.anzeige.still(); this.zeitlupe = { t: 0, halt: 0.16, f: 0.07, dauer: 1.35 }; this.anzeige.kampf(false); this.ton.droehnen(1); const m1 = Math.max(0.5, G.mass), klein = !this.E.boss, h = G.zone('Nacken').p.clone().sub(new T.Vector3(G.p.x, 0, G.p.z)).divideScalar(m1).add(new T.Vector3(G.p.x, 0, G.p.z)), y = h.y, c = Math.cos(-G.gier), s = Math.sin(-G.gier), rx = h.x - G.p.x, rz = h.z - G.p.z, x = rx * c + rz * s, z = -rx * s + rz * c, m = G.kniet || y < 17, auf = 1.45 + (G.M.daten('Tod').tritte?.at(-1) ?? 2), lang = auf + (klein ? 2.1 : 3.2), w = klemm(y / 19, 1, 1.8) * (G.name === 'weide' ? 1.3 : 1), nah = Math.min(w, 1.3);   // auf = er schlägt auf, w = Große weiter weg
    let gefallen = false, wumm = false, licht = 0;
    const e = G.masken ? 1.9 : G.gelenke || G.straenge ? 1.7 : 1;   // der Prior hat hinten Arme im Weg, die Amme ihren Buckel
    if (this.ortSzenen?.tod?.(this, [[0, [x + 5 * e, y + 2.6 * e, z - 7 * e], [x, y, z], 40], [1.5, [x - 5.5 * e, y + 4 * e, z - 6 * e], [x, y - 0.4, z], 34]], zeit)) return;
    this.szeneAn([[0, [x + 5 * e, y + 1.5 * e, z - 7 * e], [x, y, z], 40], [1.5, [x - 5.5 * e, y + 3 * e, z - 6 * e], [x, y - 0.4, z], 34], [1.52, [15 * w, 1.7, 24 * w], [0, (m ? 9 : 14) * w, 2], 56], [auf, [17 * nah, 3, 32 * nah], [0, 4 * nah, 8], 54], [lang, [21 * nah, 10, 35 * nah], [0, 3, 8], 50]], { dauer: lang, skipAb: klein ? 1.3 : 2.4, still: false, m: m1,
      bild: (t, dt) => { if (!gefallen && t > 1.45) { gefallen = true; G.fallen(); this.ausbluten(G, auf - 1.45); this.verbluten(G, auf - 1.45); this.zeitlupe = null; this.ton.knarren(1.6, 0.5); } if (!wumm && t > auf + 0.1) { wumm = true; this.ton.erloest(); this.geschafft(zeit); }
        if (t > auf - 0.4 && (licht -= dt) <= 0) { licht = 0.05; const q = G.kapseln[Math.floor(Math.random() * G.kapseln.length)], r = q.a.clone().lerp(q.b, Math.random()); this.fx.keil(r.x + zuf(-2, 2), r.y + zuf(0, 2), r.z + zuf(-2, 2), zuf(-0.5, 0.5), zuf(3, 7), zuf(-0.5, 0.5), 0.07, 0.5, zuf(1.4, 2.4), { f: F.schwach, glut: 1, g: -1, zieh: 0.4 }); } },
      ende: () => { if (!gefallen) { G.fallen(); this.ausbluten(G, auf - 1.45); } if (!wumm) this.geschafft(zeit); if (klein) { this.phase = 'frei'; this.freiT = 5.5; } else { this.phase = 'ende'; const f = this.S.fuss; this.kam.gier = Math.atan2(-(G.p.x - f.x), -(G.p.z - f.z)); this.kam.nick = -0.12; } if (klein) this.sinken.push({ g: G, t: 0 }); } });
  }
  // Im Fallen schießt es aus dem Hals nach oben und läuft aus dem Mund
  verbluten(G, dauer) {
    const m = G.mass, M = G.M; this.blut.strahl({ wo: v => v.copy(G.zone('Nacken').p), hin: v => v.set(Math.sin(G.gier) * 0.45, 1.25, Math.cos(G.gier) * 0.45), m: 1.5 * m, kraft: 1.5, dauer: dauer + 1.6, takt: 1.7 }); this.blut.strahl({ wo: v => this.fressen.mund(G, v), hin: v => this.fressen.vorn(G, v, -0.5), m, kraft: 0.9, dauer: dauer + 1, takt: 1.2 });
    this.blut.schwall(this.fressen.mund(G, new T.Vector3()), this.fressen.vorn(G, new T.Vector3(), 0.1), 0.7, m); this.ton.fleisch(1, m);
  }
  // Nach dem Sturz: unter dem Hals steht eine Lache, die wächst, dazu ein paar kleinere, wo er aufschlug
  ausbluten(G, ab) { this.lachen ||= []; this.lachen.push({ G, t: ab }); }
  lachenBild(dt) {
    for (let i = (this.lachen ||= []).length - 1; i >= 0; i--) { const q = this.lachen[i]; if ((q.t -= dt) > 0) continue; this.lachen.splice(i, 1); const m = q.G.mass, p = q.G.zone('Nacken').p; this.blut.lache(p.x, p.z, 9 * m, { y: 0, zeit: 4.5 });
      for (const n of ['Kopf', 'Brust', 'Hand_L', 'Hand_R']) { const z = q.G.M.zone(n); if (z) this.blut.lache(z.p.x + zuf(-1, 1) * m, z.p.z + zuf(-1, 1) * m, zuf(2.4, 4.4) * m, { y: 0, zeit: 2.6 }); if (z && n !== 'Hand_R') this.blut.schwall(this._w2.copy(z.p).setY(Math.max(0.6, z.p.y * 0.5)), this._n.set(zuf(-1, 1), 0.9, zuf(-1, 1)).normalize(), 0.8, 1.2 * m); } this.blut.nebel(this._a.set(p.x, 0.6, p.z), this._b.set(0, 0, 0), 1, 2.2 * m); this.ton.platschen(0.9); }
  }
  geschafft(zeit) { const { id, boss } = this.E; standMerken(this.etappe + 1); if (boss) this.anzeige.sieg(zeit, SAETZE[id].sieg[0]); else { const { zahl, leben } = this.bewohner; this.anzeige.zeile('Erlöst', zahl ? (leben ? `${leben} von ${zahl} leben noch` : 'Von ihnen lebt keiner mehr') : NAMEN[id]); this.anzeige.sagen(NAMEN.alte, SAETZE[id].sieg, 2.6); } }
  verlieren() { this.phase = 'verloren'; this.endeT = 1.5; this.zeitlupe = { t: 0, halt: 0.12, f: 0.25, dauer: 2 }; this.haken.an = false; this.ton.verloren(); this.anzeige.verloren(this.gefressen); this.anzeige.spritzen(1); if (this.S.fuss.y - this.blut.boden(this.S.fuss.x, this.S.fuss.y, this.S.fuss.z) < 3) this.blut.lache(this.S.fuss.x, this.S.fuss.z, 2.2, { y: this.blut.boden(this.S.fuss.x, this.S.fuss.y, this.S.fuss.z), zeit: 1.4 }); }

  // Der Blick hält das Requiem im Kampf von selbst im Bild (Einstellung „Blick aufs Requiem“), links und rechts heißt dann um es herum.
  // Wer wischt oder den rechten Stick bewegt, hat Vorrang; nach knapp einer Sekunde übernimmt die Kamera wieder. „Blick“ und R schauen sofort hin
  blicken(dt, fuss) {
    const G = this.G, g = art(), ruhe = g === 'pad' ? this.pad.schauRuhe : g === 'touch' ? this.touch.schauRuhe : (this.mausRuhe = Math.abs(this.eingabe.dx) + Math.abs(this.eingabe.dy) > 1 ? 0 : (this.mausRuhe || 0) + dt), nk = G.zone('Nacken').p;
    if (this.touch.hinsehen) { this.touch.hinsehen = false; this.hinT = 0.9; }
    this.touch.gelenkt = this.pad.gelenkt = false; if (this.regie || !this.eingabe.gefangen) return;
    const kampf = this.phase === 'kampf', p = this._w2.copy(kampf ? nk : this.wohin || nk); if (kampf) { const s = G.gelenke && G.paar.map(n => G.zone(n)).find(q => q.zustand === 'an'), st = G.straenge && this.strang(G); if (s || st) p.copy((s || st).p); else if (G.straenge && G.zone('Nacken').zustand === 'an') p.copy(nk); else if (G.ernte) p.copy(G.ernte.loch); else if (G.gelenke && G.zone('Nacken').zustand === 'an') p.copy(nk); else p.set((G.p.x + nk.x) / 2, nk.y * 0.8, (G.p.z + nk.z) / 2); }   // bei der Amme geht der Blick dorthin, wo sie gleich hineingreift, dann zum Handgelenk, dann zum Nacken
    if (this.hinT > 0) { this.hinT -= dt; if (ruhe < 0.05 && this.hinT < 0.75) this.hinT = 0; else if (kampf || this.wohin) { this.touch.gelenkt = this.pad.gelenkt = true; this.kam.hinsehen(dt, fuss, p, 1.5, { tempo: 9 }); return; } }
    if (!kampf || !SICHT.fest || ruhe < 0.75) return;
    const l = Math.hypot(p.x - fuss.x, p.z - fuss.z); if (l > (G.gelenke ? 260 : 120)) return;
    this.touch.gelenkt = this.pad.gelenkt = true; this.kam.hinsehen(dt, fuss, p, klemm((ruhe - 0.75) / 0.5) * klemm((l - 2) / 7));
  }

  // Der Strang, der am nächsten ist und noch hält; der bisherige behält einen Vorsprung, damit der Blick nicht springt
  strang(G) { let b = null, w = 1e9; for (const n of G.paar) { const z = G.zone(n); if (z.zustand !== 'an') continue; const d = z.p.distanceTo(this.brust) - (n === this.strangN ? 9 : 0); if (d < w) { w = d; b = z; } } this.strangN = b?.name; return b; }

  // ---------- je Bild ----------
  zeit(dt) { const Z = this.zeitlupe; if (!Z) return 1; Z.t += dt; if (Z.t < Z.halt) return 0.02; const u = (Z.t - Z.halt) / Z.dauer; if (u >= 1) { this.zeitlupe = null; return 1; } return Z.f + (1 - Z.f) * u * u * u; }
  bild(dtSpiel, dt, fuss) {
    this.ortSzenen?.bild(this, dtSpiel, fuss);
    const S = this.S, G = this.G; this.ziel = this.zielen(); for (const f of this.leute) { const l = f.huelle.position.distanceTo(fuss); f.huelle.visible = l < 48; const nah = l < 22; if (f.nah !== nah) { f.nah = nah; f.huelle.traverse(o => { if (o.isMesh && o.name !== 'Umriss') o.castShadow = nah; }); } if (l < 48) f.bild(dtSpiel, { tempo: 0, amBoden: true, steigt: false }); }
    const nah = !!this.ziel; if (nah && !this.warNah) this.ton.bereit(); this.warNah = nah; this.touch.bereit = nah || !!this.griffT; this.touch.wartet = this.wunschT > 0 && !nah;
    this.schattenBild(); this.haken.riese = this.nah.lebt ? this.nah : null; this.klingen.bild(dtSpiel, { seile: this.haken.seiten, flug: !!this.hieb, griff: !!this.griffT });
    // Blut: Wunden laufen, Klingen tropfen nach, am Mantel trocknet es langsam; wer kaum noch lebt, verliert selbst welches
    for (const g of this.trupp) if (g.M.gruppe.visible) g.M.wunden?.bild(dtSpiel); this.lachenBild(dtSpiel); this.fressen.bild(dtSpiel, fuss); this.bewohner.bild(dtSpiel, this.kam.k); this.blut.bild(dtSpiel, fuss); WELT.blutig.value += (0.12 - WELT.blutig.value) * (1 - Math.exp(-dtSpiel * 0.012)); this.klingen.rot.value *= Math.exp(-dtSpiel * 0.8); this.nassT = Math.max(0, (this.nassT || 0) - dtSpiel);
    const wund = this.phase === 'kampf' && this.herzen === 1; if ((this.nassT > 0 || wund) && dtSpiel > 0 && (this.tropfT = (this.tropfT || 0) - dtSpiel) <= 0) { this.tropfT = wund && this.nassT <= 0 ? 0.34 : 0.07 + (3.5 - this.nassT) * 0.06; const a = this.klingen.arme[Math.random() < 0.5 ? 0 : 1], p = wund && this.nassT <= 0 ? this._a.copy(this.brust) : a.spitze.getWorldPosition(this._a), v = this.tempo3; this.blut.tropfen(p.x, p.y, p.z, v.x * 0.7, v.y * 0.7, v.z * 0.7, 0.016, 0.07, 2, { fleck: S.amBoden && Math.random() < 0.6 ? zuf(0.08, 0.2) : 0, faden: 0.6 }); }
    if (S.ereignis === 'landung' && this.blut.nass(fuss.x, fuss.y, fuss.z)) { const w = klemm(S.fallTempo / 18, 0.2, 1); for (let i = 0; i < 22; i++) { const q = i / 22 * 6.283, h = zuf(2, 6) * w; this.blut.tropfen(fuss.x, fuss.y + 0.1, fuss.z, Math.cos(q) * h, zuf(2, 6) * w, Math.sin(q) * h, zuf(0.02, 0.05), zuf(0.08, 0.3), 1.4, { fleck: i % 4 ? 0 : zuf(0.15, 0.4) }); } this.besudeln(0.15 * w); this.ton.platschen(w); }
    // Rütteln durch Schritte und Treffer
    this.beben0 *= Math.exp(-dt * 4.2); this.kam.wackeln = this.beben0 * 9;
    this.blicken(dt, fuss);
    // In den Säcken lebt noch jemand: ab und zu hört man den nächsten
    if ((this.klageT = (this.klageT ?? 6) - dt) <= 0) { this.klageT = 5 + Math.random() * 9; let q = null, d = 34; for (const s of this.ort.saecke || []) { const l = s.p.distanceTo(S.fuss); if (l < d) { d = l; q = s; } } if (q && !this.regie) { const w = Math.atan2(q.p.x - S.fuss.x, q.p.z - S.fuss.z) - this.kam.gier; this.ton.klage(1 - d / 40, Math.max(-0.8, Math.min(0.8, Math.sin(w)))); } }
    if (this.phase === 'kampf' && this.herzen === 1 && (this.herzT = (this.herzT || 0) - dt) <= 0) { this.herzT = 1.05; this.ton.herz(); }
    this.heldAus = !!this.gefressen || !!this.heldWeg || (this.schonT > 0.35 && this.anzeige.blinkt && Math.floor(this.schonT * 14) % 2 === 0);
    this.anzeige.bild(dt);
  }
}
