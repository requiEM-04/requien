// Der Kampf gegen ein Requiem: Klingen, Hieb mit Zielhilfe, Herzen, Szenen, Ablauf. start.js ruft vor (vor der Steuerung),
// nach (nach der Physik) und bild (je Bild). Seile und Gas: zweiseil.js, der Riese selbst: gegner.js.
// Regie-Blatt:
// - Der eine Moment: mit vollem Schwung von hinten an den Nacken, die Zeit dehnt sich, beide Klingen ziehen durch, er fällt.
// - Ein Hieb zieht die Figur die letzten Meter zum Ziel (Daumen zielen grob), aber nur Tempo schneidet: die Wucht ist das
//   Tempo beim Druck auf die Taste. Zu langsam prallt am stehenden Riesen ab.
// - Treffer: Bild steht kurz, dann Zeitlupe, Splitter, die Figur springt vom Körper weg und hat gleich wieder Raum zum Schwingen.
import * as T from 'drei';
import { Gegner } from './gegner.js?v=v0.17';
import { Riese } from './riese.js?v=v0.17';
import { Kampfton } from './kampfton.js?v=v0.17';
import { Kampfanzeige } from './kampfanzeige.js?v=v0.17';
import { fliegen, umlenken } from './zweiseil.js?v=v0.17';
import { PALETTE } from './farben.js?v=v0.17';
import { NAMEN } from './namen.js?v=v0.17';
import { RUHE } from './ruhe.js?v=v0.17';
import { ruetteln } from './pad.js?v=v0.17';
import { art, TOUCH } from './geraet.js?v=v0.17';
import { Klingen } from './klingen.js?v=v0.17';

const RAND = 122, HERZEN = 4, SCHON = 1.3;
const HIEB = ['Hieb', 'KeyE', 'KeyF'], farbe = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const F = { schwach: farbe(PALETTE.schwach[0]), eis: farbe('#BFF1FF'), weiss: [1, 1, 1], holz: farbe(PALETTE.rinde[1]), staub: farbe(PALETTE.laub[1]), glut: farbe(PALETTE.lampe[0]) };
const BODEN = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2), Z = new T.Vector3(0, 0, 1), zuf = (a, b) => a + Math.random() * (b - a), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), winkel = a => Math.atan2(Math.sin(a), Math.cos(a)), weich = u => u * u * (3 - 2 * u);

export class Kampf {
  constructor(o) {
    Object.assign(this, o); this.S = o.steuerung; this.ton = new Kampfton(); this.uhr = 0; this.brust = new T.Vector3(); this.tempo3 = new T.Vector3(); this.phase = 'ruhe'; this.herzen = HERZEN; this.schonT = 0; this.zeitlupe = null; this.wellen = []; this.regie = null; this.hieb = null; this.hiebKalt = 0; this.beben0 = 0;
    this._a = new T.Vector3(); this._b = new T.Vector3(); this._n = new T.Vector3(); this._v = new T.Vector3();
    this.kam.zoom = 1.32; this.haken.held = this.held; this.haken.staemme = this.staemme;
  }
  async laden(loader) {
    const m = await new Riese().laden(loader); m.gruppe.traverse(n => { if (n.isMesh || n.isSkinnedMesh) n.frustumCulled = false; }); this.szene.add(m.gruppe);
    this.G = new Gegner(this, m, { ort: new T.Vector3(0, 0, -6), blick: 0 }); this.haken.riese = this.G;
    this.schattenBauen(); this.klingen = new Klingen(this.szene, this.held); this.anzeige = new Kampfanzeige(this);
    this.kam.regie = (dt, k) => this.szeneBild(dt, k);
    addEventListener('pointerdown', () => { this.tipp = true; }, true); addEventListener('keydown', e => { if (!e.repeat) this.tipp = true; }, true);
    return this;
  }
  // Der Weltschatten steht fest, darum liegen unter dem Riesen eigene dunkle Flecken: Füße, Hände, Rumpf
  schattenBauen() {
    const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), { uv, vec2, smoothstep, color, float } = T.TSL, d = uv().sub(vec2(0.5)).length();
    m.colorNode = color(PALETTE.laub[2]).mul(0.5); m.opacityNode = float(1).sub(smoothstep(0.4, 0.5, d)).mul(0.5); m.polygonOffset = true; m.polygonOffsetFactor = -4; const g = new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
    this.schatten = [['Becken', 5.5], ['Ballen_L', 2.4], ['Ballen_R', 2.4], ['Faust_L', 1.9], ['Faust_R', 1.9]].map(([n, r], i) => { const o = new T.Mesh(g, m); o.userData = { n, r }; o.renderOrder = 1; o.position.y = 0.05 + i * 0.012; o.frustumCulled = false; this.szene.add(o); return o; });
  }
  schattenBild() { for (const o of this.schatten) { const p = this.G.M.punkt(o.userData.n, this._a), f = klemm(1.15 - p.y / 34, 0.35, 1.1); o.position.x = p.x; o.position.z = p.z; o.scale.setScalar(o.userData.r * this.G.mass * f); } }
  get angreifbar() { return this.phase === 'kampf' && this.schonT < 0.9 && !this.griffT; }
  // Anfang (wach = false: Riese schläft, Auftritt kommt noch) oder nach einer Niederlage gleich weiter
  neu(wach = this.gesehen) {
    this.phase = wach ? 'kampf' : 'schlaf'; this.herzen = HERZEN; this.uhr = 0; this.schonT = 1; this.griffT = 0; this.hieb = null; this.zeitlupe = null; this.wellen.length = 0; this.S.lenker = null; this.regie = null; this.haken.an = true; this.haken.gas = 1;
    this.haken.alleLoesen(); this.S.zurueck(this.start, this.blick + Math.PI); this.kam.gier = this.blick; this.kam.nick = -0.08; this.G.neu(wach); this.anzeige.neu(); document.body.classList.remove('szene');
  }

  // ---------- je Schritt ----------
  vor(dt) {
    const S = this.S, e = this.eingabe, spielt = e.gefangen;
    this.brust.copy(S.fuss); this.brust.y += 1.05; this.tempo3.set(S.v.x, S.vy, S.v.z);
    if (!spielt && !this.immer) return;
    this.zeitT = (this.zeitT || 0) + dt; this.schonT = Math.max(0, this.schonT - dt); this.hiebKalt = Math.max(0, this.hiebKalt - dt); if (this.phase === 'kampf') this.uhr += dt;
    this.G.schritt(dt);
    const taste = HIEB.some(c => e.neu(c));
    if (this.phase === 'schlaf') { const d = Math.hypot(S.fuss.x - this.G.p.x, S.fuss.z - this.G.p.z); if (d < 34 || (this.haken.S.amBoden && S.fuss.y < 3 && d < 48)) this.auftritt(); }
    if (this.griffT) this.imGriff(dt, taste);
    else if (taste && !this.regie && (this.phase === 'kampf' || this.phase === 'schlaf' || this.phase === 'frei')) this.wunschT = 0.22;
    this.wunschT = Math.max(0, (this.wunschT || 0) - dt); if (this.wunschT > 0 && this.hiebKalt <= 0 && !this.hieb && !this.griffT && !this.regie) this.schlagen();
    if (this.phase === 'verloren' && (this.endeT -= dt) <= 0) this.neu(true);
    this.wellenSchritt(dt);
    // Rand des Waldes: der Wind schiebt zurück
    const l = Math.hypot(S.fuss.x, S.fuss.z); if (l > RAND) { const f = (l - RAND) * 3 * dt; S.v.x -= S.fuss.x / l * f * 4; S.v.z -= S.fuss.z / l * f * 4; }
    // weiche Decke: über dem Kopf des Riesen wird jeder Aufstieg müde, der Kampf bleibt auf seiner Höhe
    if (!S.amBoden && S.vy > 0 && S.fuss.y > 38) S.vy = Math.max(0, S.vy - (S.fuss.y - 38) * 1.6 * dt);
    if (!S.amBoden && !S.haken && !S.lenker) umlenken(S.v, S.fuss, this.staemme, dt);
    // am Körper des Riesen gleitet man ab, statt durch ihn zu fliegen
    if (!S.lenker) { const n = this._n, d = this.G.naehe(this.brust, n) - 0.55; if (d < 0.25) { const v = this._v.set(S.v.x, S.vy, S.v.z), r = v.dot(n); if (r < 0) v.addScaledVector(n, -r); if (d < 0) v.addScaledVector(n, Math.min(9, -d * 14)); S.v.set(v.x, 0, v.z); S.vy = v.y; } }
  }
  nach(dt) {
    const S = this.S, h = this.haken;
    if (h.stoss) { this.ton.gas(); ruetteln(0.5, 0.4, 100); this.kam.stoss({ sicht: 6 }); this.schonT = Math.max(this.schonT, 0.36); this.gasRing(S.fuss, h.stossR); }
    if (h.gasAn) { if ((this.zischT = (this.zischT || 0) - dt) <= 0) { this.zischT = 0.075; this.ton.zischen(); } const v = this.tempo3; for (let i = 0; i < 2; i++) this.fx.ballen(S.fuss.x + zuf(-0.2, 0.2), S.fuss.y + 0.85, S.fuss.z + zuf(-0.2, 0.2), v.x * 0.55 + zuf(-1.4, 1.4), v.y * 0.5 - 2 + zuf(-1, 1), v.z * 0.55 + zuf(-1.4, 1.4), zuf(0.1, 0.2), zuf(0.22, 0.4), { a: 0.55, f: F.eis, wachs: 3.2, g: 0 }); }
    if (S.lenker || !this.G.lebt) return;
    // steckt man doch im Körper: sanft hinausschieben
    this.brust.copy(S.fuss); this.brust.y += 1.05; const d = this.G.naehe(this.brust, this._n) - 0.35; if (d < 0) { const p = S.kapsel.koerper.translation(), q = Math.min(0.5, -d); S.kapsel.koerper.setNextKinematicTranslation({ x: p.x + this._n.x * q, y: Math.max(S.kapsel.mitte + 0.02, p.y + this._n.y * q), z: p.z + this._n.z * q }); }
  }

  // ---------- Hieb ----------
  // Beste Schwachstelle vor der Kamera oder dicht neben einem; der Nacken nur von hinten oder oben
  zielen() {
    if (this.phase !== 'kampf' || this.griffT) return null;
    const p = this.brust, k = this.kam.k, b = k.getWorldDirection(this._a), v = this.tempo3.length(), weit = 15 + v * 0.3; let best = null, wert = 1e9;
    for (const n of ['Nacken', 'Knie_L', 'Knie_R']) {
      const z = this.G.zone(n); if (z.zustand !== 'an') continue; const r = this._b.subVectors(z.p, p), l = r.length(); if (l > weit) continue;
      if (n === 'Nacken' && !this.G.kniet) { const s = Math.sin(this.G.gier), c = Math.cos(this.G.gier); if (-(r.x * s + r.z * c) > 1.5 && r.y > -3) continue; }
      const w = r.divideScalar(Math.max(0.01, l)).dot(b); if (w < 0.42 && l > 7) continue; const g = l * (1.4 - w) * (n === 'Nacken' ? 0.75 : 1); if (g < wert) { wert = g; best = z; }
    }
    return best;
  }
  schlagen() {
    this.wunschT = 0; const S = this.S, z = this.zielen(), v = this.tempo3.length(); this.hiebKalt = 0.4; this.klingen.schlag(); this.ton.schlag(); ruetteln(0.1, 0.35, 60);
    if (!z) { if (!S.amBoden && !S.haken) { const b = this.kam.k.getWorldDirection(this._a); S.v.x += b.x * 4; S.v.z += b.z * 4; S.vy = Math.max(S.vy, -4) + 1.5; } return; }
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
    const S = this.S, z = H.z, erg = this.G.treffer(z, H.wucht), stark = klemm((H.wucht - 14) / 22), p = z.p.clone(), weg = this._b.set(this.brust.x - z.p.x, 0, this.brust.z - z.p.z); if (weg.lengthSq() < 0.2) weg.set(-Math.sin(this.G.gier), 0, -Math.cos(this.G.gier)); weg.normalize();
    this.hieb = null; S.lenker = null; this.schonT = Math.max(this.schonT, 0.55); this.klingen.schlag(true); S.amBoden = false; S.kapsel.bodenfang(false); this.haken.gas = Math.min(1, this.haken.gas + 0.35);
    if (erg === 'abprall') { S.v.set(weg.x * 10, 0, weg.z * 10); S.vy = 7; this.ton.abprall(); this.funken(p, F.weiss, 12, 9); this.kam.stoss({ sicht: -2 }); ruetteln(0.6, 0.2, 90); this.anzeige.zeile('Zu langsam', 'Hol mehr Schwung'); return; }
    // vom Körper weg und hinauf: gleich wieder Platz für die Seile
    const tief = z.name !== 'Nacken'; S.v.set(weg.x * (tief ? 12 : 15), 0, weg.z * (tief ? 12 : 15)); S.vy = tief ? 15 : 12; S.schwebe = 0.8;
    this.ton.treffer(stark); ruetteln(1, 0.8, 200); this.kam.stoss({ sicht: 8 + stark * 5 }); this.ruettle(0.5 + stark * 0.5); this.schnitt(p, weg, stark);
    if (erg === 'tod') { this.tod(p); return; }
    const kerbe = erg === 'kerbe'; this.zeitlupe = { t: 0, halt: kerbe ? 0.1 : 0.07, f: 0.22, dauer: kerbe ? 0.55 : 0.3 };
    if (kerbe) { this.anzeige.kerbe(); this.anzeige.zeile('Er schützt den Nacken', 'Brich ihm ein Knie'); this.brueller(this.G, 0.4); } else if (erg === 'kniefall') { this.zeitlupe.dauer = 0.6; this.anzeige.zeile('Er kniet', 'Jetzt der Nacken'); this.ton.knarren(1.1, 0.7); } else this.anzeige.zeile('Ein Knie gebrochen', 'Der Nacken liegt frei');
  }

  // ---------- Riese trifft Figur ----------
  verletzen(dir, stoss, zahl = 1) {
    if (this.schonT > 0 || this.phase !== 'kampf') return false; const S = this.S;
    this.herzen -= zahl; this.schonT = SCHON; this.hieb = null; S.lenker = null; this.griffT = 0; this.haken.alleLoesen(); S.amBoden = false; S.kapsel.bodenfang(false);
    S.v.set(dir.x * stoss, 0, dir.z * stoss); S.vy = Math.max(8, Math.min(16, dir.y * stoss * 0.6 + 8)); this.ton.verletzt(); ruetteln(1, 1, 320); this.kam.stoss({ sicht: -6, delle: 0.2 }); this.ruettle(1.4); this.zeitlupe = { t: 0, halt: 0.07, f: 0.45, dauer: 0.3 }; this.anzeige.getroffen(); this.funken(this.brust, F.weiss, 14, 11);
    if (this.herzen <= 0) this.verlieren(); return true;
  }
  greifen(g) { if (this.schonT > 0 || this.phase !== 'kampf') return false; this.griffT = 2.7; this.griffN = 0; this.hieb = null; this.haken.alleLoesen(); this.haken.an = false; this.S.lenker = dt => this.haengen(dt); this.ton.wucht(); this.ton.knarren(0.5, 1.4); ruetteln(0.9, 0.5, 260); this.ruettle(0.8); return true; }
  haengen(dt) { const S = this.S, p = this.G.M.punkt('Faust_R', this._a); p.y -= 1; const q = S.kapsel.koerper.translation(), y = p.y + S.kapsel.mitte, f = Math.min(1, dt * 16); S.kapsel.koerper.setNextKinematicTranslation({ x: q.x + (p.x - q.x) * f, y: q.y + (y - q.y) * f, z: q.z + (p.z - q.z) * f }); S.v.set(0, 0, 0); S.vy = 0; S.amBoden = false; S.kapsel.waende = []; S.tempoEcht = 0; S.blick += winkel(this.G.gier + Math.PI - S.blick) * f; return 0; }
  imGriff(dt, taste) {
    this.griffT -= dt; if (taste) { this.griffN++; this.klingen.schlag(); this.ton.treffer(0.2); this.funken(this.brust, F.holz, 8, 6); this.ruettle(0.35); ruetteln(0.4, 0.5, 60); }
    const n = 5; this.anzeige.griff(this.griffN / n, this.griffT / 2.7); const los = this.griffN >= n; if (!los && this.griffT > 0) return;
    this.griffT = 0; this.S.lenker = null; this.haken.an = true; this.anzeige.griff(null); this.G.oeffnen(los); const g = this.G.gier, x = Math.sin(g), z = Math.cos(g);
    if (los) { this.S.v.set(x * 16, 0, z * 16); this.S.vy = 13; this.S.schwebe = 0.7; this.schonT = 1.2; this.haken.gas = 1; this.ton.treffer(0.7); this.schnitt(this.brust.clone(), new T.Vector3(x, 0, z), 0.4); this.zeitlupe = { t: 0, halt: 0.05, f: 0.3, dauer: 0.35 }; } else { this.schonT = 0; this.verletzen(new T.Vector3(x, 0.4, z), 20, 2); }
  }
  schockwelle(p, r) { this.wellen.push({ p, r, r0: 1, t: 0, traf: false }); this.beben(p, 2); this.fx.ring(this._a.copy(p).setY(0.4), BODEN, 2, r, r / 26, { dicke: 0.1, a: 0.9, f: F.weiss, glut: 0.2 }); this.fx.ring(this._a, BODEN, 1, r * 0.7, r / 30, { dicke: 0.18, a: 0.6, f: F.staub }); }
  wellenSchritt(dt) { for (let i = this.wellen.length - 1; i >= 0; i--) { const w = this.wellen[i]; w.t += dt; w.r0 = w.t * 26; const d = Math.hypot(this.S.fuss.x - w.p.x, this.S.fuss.z - w.p.z); if (!w.traf && this.S.fuss.y < 2.2 && d < w.r0 && d > w.r0 - 5) { w.traf = true; this.verletzen(this._n.set(this.S.fuss.x - w.p.x, 0, this.S.fuss.z - w.p.z).normalize().setY(0.5), 17); } if (w.r0 > w.r) this.wellen.splice(i, 1); } }
  warnen(g, a) { this.anzeige.gefahr(a); if (a.art === 'griff') this.ruettle(0.2); }

  // ---------- Bild-Wucht ----------
  ruettle(x) { this.beben0 = Math.min(2.4, Math.max(this.beben0, x)); }
  beben(p, st) { const d = Math.hypot(p.x - this.brust.x, p.z - this.brust.z); this.ton.tritt(d / Math.max(0.6, st)); this.ruettle(st * 0.75 / (1 + (d / 26) ** 2)); if (st >= 1 && d < 40) ruetteln(0.7 * st / 2, 0.2, 160); const n = st > 1 ? 26 : 12; for (let i = 0; i < n; i++) { const w = i / n * 6.283, s = zuf(5, 11) * (0.6 + st * 0.5); this.fx.ballen(p.x + Math.cos(w) * 1.6, 0.4, p.z + Math.sin(w) * 1.6, Math.cos(w) * s, zuf(1, 4) * st, Math.sin(w) * s, zuf(0.7, 1.4) * (0.7 + st * 0.4), zuf(0.7, 1.3), { a: 0.75, f: F.staub, wachs: 2.4 }); } }
  luftzug(p, v) { const l = v.length(); if (l < 3) return; for (let i = 0; i < 14; i++) this.fx.linie(p.x + zuf(-3, 3), p.y + zuf(-3, 3), p.z + zuf(-3, 3), v.x / l, v.y / l, v.z / l, zuf(3, 7), zuf(0.03, 0.06), zuf(0.25, 0.45), 0.8); }
  brueller(g, st = 1) { this.ton.droehnen(1.2 + st * 1.4); this.ruettle(0.5 + st * 0.6); const p = g.M.punkt('Kopf', this._a); this.fx.zurKamera && this.fx.ring(p, this.fx.zurKamera, 2, 20 * st + 6, 0.8, { dicke: 0.08, a: 0.5, f: F.weiss }); }
  funken(p, f, n, s0) { for (let i = 0; i < n; i++) { const w = zuf(0, 6.283), h = zuf(-0.5, 1), c = Math.sqrt(1 - Math.min(1, h * h)), s = zuf(0.4, 1) * s0; this.fx.keil(p.x, p.y, p.z, Math.cos(w) * c * s, h * s + 2, Math.sin(w) * c * s, zuf(0.04, 0.09), zuf(0.25, 0.6), zuf(0.25, 0.6), { f, glut: 0.9, g: 14, zieh: 1.2 }); } }
  schnitt(p, n, st) {
    this.funken(p, F.schwach, 26, 15 + st * 9); this.funken(p, F.weiss, 10, 20);
    for (let i = 0; i < 16; i++) { const s = zuf(4, 13); this.fx.keil(p.x + zuf(-0.7, 0.7), p.y + zuf(-0.5, 0.5), p.z + zuf(-0.7, 0.7), n.x * s + zuf(-5, 5), zuf(1, 10), n.z * s + zuf(-5, 5), zuf(0.09, 0.2), zuf(0.3, 0.8), zuf(0.7, 1.3), { f: F.holz, glut: 0, g: 20, zieh: 0.6 }); }
    for (let i = 0; i < 9; i++) this.fx.ballen(p.x, p.y, p.z, n.x * zuf(2, 8) + zuf(-3, 3), zuf(0, 5), n.z * zuf(2, 8) + zuf(-3, 3), zuf(0.35, 0.8), zuf(0.5, 1), { a: 0.5, f: F.schwach, wachs: 2.4, g: -1 });
    const q = this.fx.zurKamera; if (q) { this.fx.ring(p, q, 0.6, 6 + st * 4, 0.42, { dicke: 0.1, a: 1, f: F.weiss, glut: 0.5 }); this.fx.ring(p, q, 0.3, 3.4, 0.34, { dicke: 0.2, a: 0.9, f: F.schwach, glut: 0.6 }); }
    if (!RUHE.sanft) this.anzeige.schnitt(p, st);
  }
  gasRing(p, r) { const q = this._q ||= new T.Quaternion(); q.setFromUnitVectors(Z, r); this.fx.ring(this._a.copy(p).setY(p.y + 0.9), q, 0.3, 2.4, 0.3, { dicke: 0.18, a: 0.85, f: F.eis, glut: 0.1 }); for (let i = 0; i < 12; i++) this.fx.ballen(p.x, p.y + 0.8, p.z, -r.x * zuf(4, 12) + zuf(-2, 2), -r.y * zuf(4, 12) + zuf(-2, 2), -r.z * zuf(4, 12) + zuf(-2, 2), zuf(0.14, 0.3), zuf(0.3, 0.5), { a: 0.6, f: F.eis, wachs: 3, g: 0 }); }

  // ---------- Szenen ----------
  // Bahn: [Zeit, Lage, Blickziel, Sichtfeld] im Rahmen des Riesen (x quer, z nach vorn); feste = Rahmen einfrieren
  szeneAn(bahn, { dauer, ende, skipAb = 0.7, bild = null, still = true }) {
    const G = this.G; this.regie = { t: 0, bahn, dauer, ende, skipAb, bild, p: G.p.clone(), g: G.gier, v: this.tempo3.clone() }; this.tipp = false; this.haken.alleLoesen(); this.haken.an = false; document.body.classList.add('szene'); this.anzeige.szene(true);
    if (still) { this.S.lenker = () => { this.S.v.set(0, 0, 0); this.S.vy = 0; const p = this.S.kapsel.koerper.translation(); this.S.kapsel.koerper.setNextKinematicTranslation(p); this.S.tempoEcht = 0; return 0; }; }
  }
  szeneAus() { const R = this.regie; if (!R) return; this.regie = null; this.S.lenker = null; this.haken.an = true; this.zeitlupe = null; document.body.classList.remove('szene'); this.anzeige.szene(false); R.ende?.(); }
  szeneBild(dt, k) {
    const R = this.regie; if (!R || (!this.eingabe.gefangen && !this.immer)) return !!R; R.t += dt; R.bild?.(R.t, dt);
    if (this.tipp && R.t > R.skipAb) { this.tipp = false; R.skip = true; this.szeneAus(); return false; } this.tipp = false; if (R.t >= R.dauer) { this.szeneAus(); return false; }
    const B = R.bahn; let i = 0; while (i < B.length - 2 && R.t >= B[i + 1][0]) i++; const [t0, a0, z0, f0] = B[i], [t1, a1, z1, f1] = B[i + 1]; let u = klemm((R.t - t0) / Math.max(0.001, t1 - t0)); u = weich(u); const c = Math.cos(R.g), s = Math.sin(R.g);
    const w = (v, a, b) => { const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, z = a[2] + (b[2] - a[2]) * u; return v.set(R.p.x + x * c + z * s, y, R.p.z - x * s + z * c); };
    w(k.position, a0, a1); k.lookAt(w(this._b, z0, z1)); const f = f0 + (f1 - f0) * u; if (Math.abs(k.fov - f) > 0.05) { k.fov = f; k.updateProjectionMatrix(); } return true;
  }
  auftritt() {
    this.phase = 'auftritt'; this.gesehen = true; const G = this.G; let laut = false, da = false; G.aufwachen(null); this.ton.knarren(1.8, 0.6);
    const c = G.M.daten('Auftritt'), tp = 1.25, d = (c.stoss?.[0] ?? c.dauer * 0.7) / tp - 0.35, br = d + 0.35, ende = c.dauer / tp - 0.15;
    this.szeneAn([[0, [9, 1.5, 21], [0, 3.5, 0], 42], [d * 0.4, [2, 1.3, 22], [0, 8, 0], 48], [d * 0.8, [1, 1.6, 23], [0, 17, 0], 60], [d, [1.5, 15, 17], [0, 21.5, 0], 52], [br + 0.5, [0.4, 20, 11.5], [0, 22.3, 0], 46], [ende, [-5, 12, 27], [0, 16, 0], 64]], { dauer: ende,
      bild: t => { if (!laut && t > br) { laut = true; this.anzeige.titel(NAMEN.erster, NAMEN.ersterUnter); } if (!da && t > d * 0.25) { da = true; this.ton.knarren(d * 0.5, 0.55); } },
      ende: () => { this.phase = 'kampf'; this.uhr = 0; if (!laut) this.anzeige.titel(NAMEN.erster, NAMEN.ersterUnter); G.wach(); const S = this.S; this.schonT = 1.2; this.kam.gier = Math.atan2(-(G.p.x - S.fuss.x), -(G.p.z - S.fuss.z)); this.kam.nick = klemm(Math.atan2(13 - S.fuss.y, Math.hypot(G.p.x - S.fuss.x, G.p.z - S.fuss.z)), -0.5, 0.4); this.anzeige.kampf(true); } });
  }
  // Der letzte Schnitt: Bild steht, die Kamera zieht um den Nacken, dann von unten, wie er fällt
  tod(p) {
    const G = this.G, zeit = this.uhr; this.phase = 'tod'; this.zeitlupe = { t: 0, halt: 0.16, f: 0.07, dauer: 1.35 }; this.anzeige.kampf(false); this.ton.droehnen(1); const h = G.zone('Nacken').p.clone(), y = h.y, c = Math.cos(-G.gier), s = Math.sin(-G.gier), rx = h.x - G.p.x, rz = h.z - G.p.z, x = rx * c + rz * s, z = -rx * s + rz * c, m = G.kniet || y < 17; let gefallen = false, wumm = false, licht = 0;
    this.szeneAn([[0, [x + 5, y + 1.5, z - 7], [x, y, z], 40], [1.5, [x - 5.5, y + 3, z - 6], [x, y - 0.4, z], 34], [1.52, [15, 1.7, 24], [0, m ? 9 : 14, 2], 56], [4.2, [12, 2.2, 21], [0, 4, 7], 52], [8.4, [17, 11, 27], [0, 4, 5], 50]], { dauer: 8.4, skipAb: 2.4, still: false,
      bild: (t, dt) => { if (!gefallen && t > 1.45) { gefallen = true; G.fallen(); this.zeitlupe = null; this.ton.knarren(1.6, 0.5); } if (!wumm && t > 5) { wumm = true; this.ton.erloest(); this.anzeige.sieg(zeit); }
        if (t > 4.4 && (licht -= dt) <= 0) { licht = 0.05; const q = G.kapseln[Math.floor(Math.random() * G.kapseln.length)], r = q.a.clone().lerp(q.b, Math.random()); this.fx.keil(r.x + zuf(-2, 2), r.y + zuf(0, 2), r.z + zuf(-2, 2), zuf(-0.5, 0.5), zuf(3, 7), zuf(-0.5, 0.5), 0.07, 0.5, zuf(1.4, 2.4), { f: F.schwach, glut: 1, g: -1, zieh: 0.4 }); } },
      ende: () => { this.phase = 'frei'; if (!gefallen) G.fallen(); this.anzeige.sieg(zeit); } });
  }
  verlieren() { this.phase = 'verloren'; this.endeT = 1.5; this.zeitlupe = { t: 0, halt: 0.12, f: 0.25, dauer: 2 }; this.haken.an = false; this.ton.verloren(); this.anzeige.verloren(); }

  // ---------- je Bild ----------
  zeit(dt) { const Z = this.zeitlupe; if (!Z) return 1; Z.t += dt; if (Z.t < Z.halt) return 0.02; const u = (Z.t - Z.halt) / Z.dauer; if (u >= 1) { this.zeitlupe = null; return 1; } return Z.f + (1 - Z.f) * u * u * u; }
  bild(dtSpiel, dt, fuss) {
    const S = this.S, G = this.G; this.ziel = this.zielen(); const nah = !!this.ziel; if (nah && !this.warNah) this.ton.bereit(); this.warNah = nah; this.touch.bereit = nah || !!this.griffT;
    this.schattenBild(); this.haken.riese = G.lebt ? G : null; this.klingen.bild(dtSpiel, { seile: this.haken.seiten, flug: !!this.hieb, griff: !!this.griffT });
    // Rütteln durch Schritte und Treffer
    this.beben0 *= Math.exp(-dt * 4.2); this.kam.wackeln = this.beben0 * 9;
    // Mit Fingern und Stick hält die Kamera den Riesen von selbst grob im Bild, solange man nicht schaut
    const weich = art() !== 'maus' && TOUCH.folgt, ruhe = art() === 'pad' ? this.pad.schauRuhe : this.touch.schauRuhe; this.touch.gelenkt = this.pad.gelenkt = false;
    if (weich && this.phase === 'kampf' && !this.regie && ruhe > 0.7) { const x = G.p.x - fuss.x, z = G.p.z - fuss.z, l = Math.hypot(x, z); if (l < 75) { const w = winkel(Math.atan2(-x, -z) - this.kam.gier), st = klemm((ruhe - 0.7) / 0.8) * klemm((l - 3) / 8); this.touch.gelenkt = this.pad.gelenkt = true; const zy = (G.kniet ? 12 : 17) - fuss.y, nick = klemm(Math.atan2(zy, Math.max(12, l)) * 0.75, -0.55, 0.6); this.kam.drehen(Math.sign(w) * Math.min(Math.abs(w), Math.min(2.1, Math.abs(w) * 1.9) * dt * st), (nick - this.kam.nick) * Math.min(1, dt * 1.5 * st)); } }
    if (this.phase === 'kampf' && this.herzen === 1 && (this.herzT = (this.herzT || 0) - dt) <= 0) { this.herzT = 1.05; this.ton.herz(); }
    this.held.huelle.visible = this.held.huelle.visible && !(this.schonT > 0.35 && this.anzeige.blinkt && Math.floor(this.schonT * 14) % 2 === 0);
    this.anzeige.bild(dt);
  }
}
