// Bewohner: die Menschen am Boden, während die Requien wach sind. Pilger im Wald, Trauernde in der Stadt, der Zehnte an der Naht. Sie tragen
// Laternen, kauern, laufen weg, stolpern. Hat ein Requiem Hunger (gegner.js, jagd), sucht es sich einen aus, geht hin und packt ihn; was dann
// geschieht, steht in fressen.js. Wer darunter steht, wird zertreten. Schneidet man rechtzeitig, lässt es ihn fallen und er läuft weiter.
// Alle zusammen sind ein Zeichenaufruf (feste Plätze, Bewegung im Vertex-Schritt), dazu einer für die Laternen. Nur Erwachsene.
import * as T from 'drei';
import { Stoff } from './stoffe.js?v=r0.5';
import { Feld } from './effekte.js?v=r0.5';
import { hoefeBauen } from './lichter.js?v=r0.5';
import { freieStrecke } from './physik.js?v=r0.5';
import { PALETTE } from './farben.js?v=r0.5';

const { Fn, abs, attribute, cos, cross, float, mix, normalGeometry, normalLocal, positionGeometry, select, sin, step, vec3 } = T.TSL;
const PLAETZE = 26, zuf = (a, b) => a + Math.random() * (b - a), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), winkel = a => Math.atan2(Math.sin(a), Math.cos(a));
const GROSS = 1.06, HUEFTE = 0.88;   // Maßstab der Leute, Höhe der Hüfte im Modell
const _a = new T.Vector3(), _r = new T.Vector3(), _q = new T.Quaternion(), _y = new T.Vector3(0, 1, 0), _x = new T.Vector3(1, 0, 0);
const farbe = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, F = { fleisch: farbe(PALETTE.fleisch[1]), knochen: farbe(PALETTE.hell[1]), tuch: farbe(PALETTE.leinen[2]) };

// Ein Mensch: Kittel bis zum Knie, zwei Beine, zwei Arme, Kopf. glied = 0 Rumpf, ±1 Bein, ±2 Arm. ton.a = 1: Kleid (stoffe.js, volk)
function mensch() {
  const pos = [], nor = [], ton = [], glied = [], idx = [], ring = (profil, seg, art = 0, x0 = 0, neig = 0) => { const ab = pos.length / 3;
    profil.forEach(([y, rx, rz, t, kleid, z = 0]) => { for (let i = 0; i <= seg; i++) { const w = i / seg * 6.2832, c = Math.cos(w), s = Math.sin(w), l = Math.hypot(c / rx, s / rz); pos.push(x0 + c * rx + neig * (1.36 - y), y, s * rz + z); nor.push(c / rx / l, 0.12, s / rz / l); const h = Math.min(1, t * (kleid ? 1.5 : 1.35)); ton.push(h, h, h, kleid); glied.push(art); } });
    for (let j = 0; j < profil.length - 1; j++) for (let i = 0; i < seg; i++) { const a = ab + j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } };
  ring([[0.44, 0.215, 0.185, 0.24, 1], [0.86, 0.17, 0.13, 0.46, 1], [0.97, 0.155, 0.12, 0.2, 1], [1.02, 0.16, 0.125, 0.52, 1], [1.28, 0.21, 0.135, 0.6, 1], [1.4, 0.16, 0.1, 0.62, 1], [1.44, 0.065, 0.065, 0.42, 0]], 7);
  ring([[1.42, 0.052, 0.055, 0.42, 0], [1.51, 0.064, 0.072, 0.5, 0, 0.01], [1.59, 0.084, 0.097, 0.52, 0, 0.012], [1.68, 0.082, 0.098, 0.2, 0], [1.75, 0.045, 0.056, 0.15, 0], [1.775, 0.006, 0.006, 0.14, 0]], 7);
  for (const s of [-1, 1]) { ring([[0.0, 0.05, 0.12, 0.12, 0, 0.04], [0.1, 0.05, 0.06, 0.2, 0], [0.46, 0.062, 0.066, 0.4, 0], [0.86, 0.085, 0.09, 0.3, 0]], 4, s, s * 0.1);
    ring([[0.78, 0.028, 0.036, 0.46, 0, 0.03], [0.9, 0.036, 0.04, 0.5, 0], [0.93, 0.052, 0.056, 0.48, 1], [1.36, 0.062, 0.066, 0.58, 1]], 4, s * 2, s * 0.215, s * 0.07); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('ton', new T.Float32BufferAttribute(ton, 4)); g.setAttribute('glied', new T.Float32BufferAttribute(glied, 1)); g.setIndex(idx); return g;
}
// wo = Füße und Maßstab, dreh = Drehung, lauf = (Takt der Schritte, Schwung 0 … 1, Arme hoch 0 … 1, 0 … 1 ducken, 2 = nur noch Beine, 3 = nur noch Oberkörper)
function stoff() {
  const m = new Stoff({ rolle: 'haut', ton: true, muster: null, volk: true }), wo = attribute('wo', 'vec4'), Q = attribute('dreh', 'vec4'), l = attribute('lauf', 'vec4'), g = attribute('glied', 'float');
  const drehe = v => v.add(cross(Q.xyz, cross(Q.xyz, v).add(v.mul(Q.w))).mul(2));
  m.positionNode = Fn(() => {
    const p = positionGeometry, seite = g.sign(), arm = step(1.5, abs(g)), bein = step(0.5, abs(g)).mul(arm.oneMinus()), halb = step(1.5, l.w), rest = step(2.5, l.w), duck = l.w.clamp(0, 1).mul(halb.oneMinus());
    // Glieder schwingen um Hüfte und Schulter, Arme fahren hoch, wenn er schreit
    const w = sin(l.x.add(seite.mul(1.5708))).mul(l.y).mul(bein.mul(0.95).sub(arm.mul(0.85))).add(arm.mul(l.z).mul(sin(l.x.mul(0.7).add(seite)).mul(0.3).add(2.5))), an = select(arm.greaterThan(0.5), float(1.36), float(HUEFTE)), r = an.sub(p.y).mul(arm.add(bein));
    const y = p.y.add(r.mul(cos(w).oneMinus())).toVar(), z = p.z.add(r.mul(sin(w))).toVar();
    // Rennen federt, der Rumpf wiegt sich
    y.addAssign(abs(sin(l.x)).mul(0.07).mul(l.y)); const x = p.x.add(sin(l.x).mul(0.03).mul(l.y).mul(p.y)).toVar();
    // Ducken: Beine einklappen, Rumpf nach vorn
    const o = y.sub(HUEFTE), beug = duck.mul(0.85), tief = mix(1, 0.5, duck); const oben = step(0, o); z.addAssign(oben.mul(o).mul(sin(beug))); y.assign(mix(y.mul(tief), o.mul(cos(beug)).add(float(HUEFTE).mul(tief)), oben));
    // Abgebissen: alles über dem Gürtel fällt in den Stumpf
    const weg = halb.mul(mix(step(1, p.y).max(arm), step(p.y, 1).max(bein).mul(arm.oneMinus()), rest)); x.assign(mix(x, x.mul(0.35), weg)); z.assign(mix(z, z.mul(0.35), weg)); y.assign(mix(y, float(1.0).add(sin(p.x.mul(90).add(p.y.mul(40))).mul(0.06)), weg));
    normalLocal.assign(drehe(normalGeometry)); return drehe(vec3(x, y, z).mul(wo.w)).add(wo.xyz);
  })();
  return m;
}

export class Bewohner {
  constructor(K) {
    this.K = K; const g = mensch(); this.feld = new Feld(K.szene, PLAETZE, ['wo', 'dreh', 'lauf'], g, stoff(), 0); for (const n of ['normal', 'ton', 'glied']) this.feld.g.setAttribute(n, g.attributes[n]);
    this.feld.netz.receiveShadow = true; this.feld.netz.name = 'Bewohner';
    this.L = Array.from({ length: PLAETZE }, (_, i) => ({ i, art: 'weg', p: new T.Vector3(0, -50, 0), q: new T.Quaternion(), v: new T.Vector3(), w: new T.Vector3(), gier: 0, tempo: 0, t: 0, takt: Math.random() * 9, schwung: 0, hoch: 0, duck: 0, kipp: 0, denkT: 0, laterne: i % 5 < 3, licht: new T.Vector3(0, -50, 0), glimmt: 0, gruppe: 0, G: null, halb: 0, versteckt: false }));
    this.hof = hoefeBauen(K.szene, this.L.map(() => ({ p: new T.Vector3(0, -50, 0), r: 1.5, farbe: PALETTE.lampe[0], kraft: 0.95 }))); this.hofA = this.hof.geometry.attributes.ort; this.hofA.setUsage(T.DynamicDrawUsage);
    this.gruppe = 0; this.zeiger = 0; this.zahl = 0; this.tot = 0; this.wellen = 0; this.rufT = 0; this.mitte = new T.Vector3(); this.weit = 40; this.bild(0, K.kam.k);
  }
  get hier() { return this.L.filter(b => b.gruppe === this.gruppe && b.art !== 'weg' && b.art !== 'tot'); }
  platz() { for (let k = 0; k < PLAETZE; k++) { const b = this.L[this.zeiger++ % PLAETZE]; if (b.art === 'weg' || b.gruppe !== this.gruppe || b.art === 'tot') if (b.art !== 'gepackt') return b; } return null; }
  // Einen neuen Menschen hinstellen; wo = null: er steckt gleich in einer Faust (Szenen, zweites Opfer)
  neuer(x, z, art = 'kauert') { const b = this.platz(); if (!b) return null; Object.assign(b, { art, gier: zuf(0, 6.28), tempo: 0, t: 0, schwung: 0, hoch: 0, duck: art === 'kauert' ? 1 : 0, kipp: 0, denkT: zuf(0.3, 3), glimmt: b.laterne ? 1 : 0, gruppe: this.gruppe, G: null, irrt: 0, gezaehlt: false, halb: 0, versteckt: false }); b.p.set(x, 0, z); b.v.set(0, 0, 0); b.w.set(0, 0, 0); return b; }
  frei(x, z, weit = 1.1) { for (const s of this.K.staemme) if ((s.x - x) ** 2 + (s.z - z) ** 2 < (s.r * 1.25 + weit) ** 2) return false; const w = this.K.welt, o = this.K.haken.ohne; _a.set(x, 3, z); if (freieStrecke(w, _a, _r.set(0, -1, 0), 3, o) < 2.6) return false; _a.y = 0.9; for (let k = 0; k < 4; k++) if (freieStrecke(w, _a, _r.set(Math.sin(k * 1.571), 0, Math.cos(k * 1.571)), weit, o) < weit) return false; return true; }

  // ---------- Neue Etappe ----------
  leer() { for (const b of this.L) { b.art = 'weg'; b.G = null; b.glimmt = 0; } }
  stellen(trupp, zahl) {
    this.gruppe++; this.zahl = this.tot = this.wellen = 0; const G = trupp[0], m = Math.max(...trupp.map(g => g.mass)); this.mitte.set(0, 0, 0); for (const g of trupp) this.mitte.addScaledVector(g.ort, 1 / trupp.length); this.weit = Math.min(86, G.raum * 0.75 + 26 * m); if (!zahl) return;
    for (let k = 0, i = 0; i < zahl && k < 160; k++) { const w = zuf(0, 6.283), g = trupp[i % trupp.length], d = zuf(11, 26) * g.mass, x = g.ort.x + Math.sin(w) * d, z = g.ort.z + Math.cos(w) * d; if (!this.frei(x, z)) continue; const b = this.neuer(x, z); if (!b) break; b.gier = w + Math.PI; i++; this.zahl++; }
  }
  // Sind kaum noch welche da, treibt es von draußen neue herein, höchstens zweimal je Kampf
  nachschub() {
    this.wellen++; const G = this.K.G, w0 = Math.atan2(this.K.S.fuss.x - this.mitte.x, this.K.S.fuss.z - this.mitte.z) + Math.PI;
    for (let k = 0, i = 0; i < 4 && k < 60; k++) { const w = w0 + zuf(-1.2, 1.2), d = Math.min(this.weit * 0.95, zuf(24, 36) * G.mass), x = this.mitte.x + Math.sin(w) * d, z = this.mitte.z + Math.cos(w) * d; if (!this.frei(x, z)) continue; const b = this.neuer(x, z, 'rennt'); if (!b) break; b.gier = w + Math.PI; b.denkT = 1.2; b.schwung = 1; i++; this.zahl++; }
  }

  // ---------- Was das Requiem von ihnen will ----------
  // Beute: nah genug, möglichst vorn, und wo das Requiem dafür stehen muss, steht nichts. reich = so weit vor ihm schließt sich die Hand,
  // weg = so weit geht es höchstens
  beute(G, reich, weg) {
    let best = null, wert = 1e9; for (const b of this.hier) {
      if (!['steht', 'kauert', 'rennt', 'liegt'].includes(b.art) || b.G) continue; const x = b.p.x - G.p.x, z = b.p.z - G.p.z, d = Math.hypot(x, z); if (d < reich * 0.8 || d > reich + weg) continue;
      const sx = b.p.x - x / d * reich, sz = b.p.z - z / d * reich; if (Math.hypot(sx - G.ort.x, sz - G.ort.z) > G.raum - 1 || this.K.staemme.some(s => Math.hypot(s.x - sx, s.z - sz) < s.r + 6.5 * G.mass)) continue;
      const w = Math.abs(winkel(Math.atan2(x, z) - G.gier)), k = d + w * 14 * G.mass; if (k < wert) { wert = k; best = b; }
    }
    if (best) { best.G = G; best.art = 'rennt'; best.denkT = 0; best.jagdT = 0; } else this.verirren(G, reich); return best;
  }
  // Keiner in Reichweite: der Nächste rennt vor Angst in die falsche Richtung, dem Requiem vor die Füße
  verirren(G, reich) { let b = null, d0 = 1e9; for (const q of this.hier) { if (q.G || q.irrt > 0 || !['steht', 'kauert', 'rennt'].includes(q.art)) continue; const d = Math.hypot(q.p.x - G.p.x, q.p.z - G.p.z); if (d < d0) { d0 = d; b = q; } } if (!b) return; b.art = 'rennt'; b.irrt = 7; b.zu = G; b.zuR = reich * 1.15; b.denkT = 0; }
  loslassen(b, lebt = true) { if (!b) return; b.G = null; if (b.art === 'liegt') { b.t = 0; b.auf = zuf(0.6, 1.4); } else if (b.art === 'gepackt') this.fallenLassen(b, lebt); }
  packen(b) { b.art = 'gepackt'; b.t = 0; b.hoch = 1; b.duck = 0; b.schwung = 0; b.kipp = 0; if (b.glimmt > 0) { b.glimmt = Math.min(b.glimmt, 0.9); b.faelltLicht = 0; } }
  fallenLassen(b, lebt) { b.art = 'faellt'; b.lebt = lebt; b.t = 0; b.versteckt = false; b.v.set(zuf(-2, 2), 1, zuf(-2, 2)); b.w.set(zuf(-3, 3), zuf(-2, 2), zuf(-3, 3)); if (!lebt && !b.halb) this.zaehlen(b); }
  zaehlen(b) { if (b.gruppe === this.gruppe && !b.gezaehlt) this.tot++; }
  get leben() { return Math.max(0, this.zahl - this.tot); }
  // Tritt oder Faust: wer darunter ist, ist hin. Wer daneben steht, fällt um
  tritt(p, r) { for (const b of this.L) { if (!['steht', 'kauert', 'rennt', 'liegt'].includes(b.art)) continue; const d = Math.hypot(b.p.x - p.x, b.p.z - p.z); if (d < r && !b.G) this.zermatschen(b); else if (d < r * 2.6 && b.art === 'rennt' && Math.random() < 0.3) this.stuerzen(b, 1.6); } }
  zermatschen(b) { const K = this.K, nah = 1 / (1 + (b.p.distanceTo(K.brust) / 45) ** 2); this.zaehlen(b); b.art = 'weg'; b.G = null; K.blut.schwall(_a.copy(b.p).setY(0.6), _r.set(zuf(-1, 1), 0.4, zuf(-1, 1)).normalize(), 0.8, 0.7); K.blut.lache(b.p.x, b.p.z, zuf(2, 3), { y: 0, zeit: 0.5 }); this.brocken(b.p, 9, 5); K.ton.zerdruecken(nah); }
  brocken(p, n, s = 3, runter = false) { for (let i = 0; i < n; i++) this.K.fx.keil(p.x + zuf(-0.4, 0.4), p.y + zuf(0, 0.6), p.z + zuf(-0.4, 0.4), zuf(-s, s), runter ? zuf(-2, 1) : zuf(1, s * 1.6), zuf(-s, s), zuf(0.06, 0.17), zuf(0.14, 0.5), zuf(1.4, 2.6), { f: [F.fleisch, F.fleisch, F.knochen, F.tuch][i % 4], glut: 0, g: 17, zieh: 0.2 }); }
  stuerzen(b, auf = 1e9) { if (b.art === 'liegt') return; b.art = 'liegt'; b.t = 0; b.auf = auf; b.tempo = 0; }

  // ---------- je Bild ----------
  bild(dt, kamera) {
    const K = this.K, wach = K.trupp?.filter(g => g.lebt && g.zustand !== 'schlaf') || []; let laut = null, lautD = 60;
    for (const b of this.L) {
      if (b.art === 'weg') continue; b.t += dt; if (dt > 0) this.leben_(b, dt, wach);
      if (b.art === 'rennt' && b.gruppe === this.gruppe) { const d = b.p.distanceTo(K.brust); if (d < lautD) { lautD = d; laut = b; } }
    }
    if (dt > 0 && wach.length && K.phase === 'kampf') { if ((this.rufT -= dt) <= 0) { this.rufT = zuf(1.6, 3.6); if (laut) K.ton.panik(1 / (1 + (lautD / 34) ** 2), klemm(Math.sin(Math.atan2(laut.p.x - K.brust.x, laut.p.z - K.brust.z) - K.kam.gier), -0.8, 0.8)); } if (this.wellen < 2 && this.zahl && this.hier.length < 3) this.nachschub(); }
    const { wo, dreh, lauf } = this.feld.a;
    for (const b of this.L) {
      const i = b.i, an = b.art !== 'weg' && !b.versteckt; wo.setXYZW(i, b.p.x, b.p.y, b.p.z, an ? GROSS : 0); dreh.setXYZW(i, b.q.x, b.q.y, b.q.z, b.q.w); lauf.setXYZW(i, b.takt, b.schwung, b.hoch, b.halb || b.duck);
      this.hofA.setXYZW(i, b.licht.x, b.licht.y, b.licht.z, (b.glimmt > 0 ? klemm(b.licht.distanceTo(kamera.position) * 0.03, 0.5, 1.5) : 0) * b.glimmt);
    }
    this.feld.fertig(PLAETZE); this.hofA.needsUpdate = true;
  }
  leben_(b, dt, wach) {
    const K = this.K; b.takt += dt * (b.art === 'rennt' ? 11 : b.art === 'gepackt' ? 13 : b.art === 'liegt' ? 5 : 1.4);
    if (b.art === 'gepackt') { this.lampe(b, dt); return; }   // Lage kommt aus der Faust (fressen.js)
    if (b.art === 'faellt') {
      b.v.y -= 15 * dt; b.p.addScaledVector(b.v, dt); _q.setFromAxisAngle(_a.copy(b.w).normalize(), b.w.length() * dt); b.q.premultiply(_q); b.schwung = 0.6;
      if (b.p.y <= 0.15 && b.v.y < 0) { const s = -b.v.y; b.p.y = 0; if (b.lebt) { b.art = 'liegt'; b.t = 0; b.auf = 1; b.kipp = 1.45; b.gier = K.G.gier + zuf(-0.6, 0.6); K.ton.wucht(); } else { b.art = 'tot'; b.schwung = 0; b.hoch = 0.4; b.kipp = zuf(1.35, 1.6); b.gier = zuf(0, 6.28); this.stellung(b); K.blut.lache(b.p.x, b.p.z, zuf(1.8, 2.8), { y: 0, zeit: 2.2 }); K.blut.schwall(_a.copy(b.p).setY(0.4), _r.set(0, 1, 0), 0.3, 0.5); K.ton.platschen(klemm(s / 20) / (1 + (b.p.distanceTo(K.brust) / 50) ** 2)); } }
      this.lampe(b, dt); return;
    }
    if (b.art === 'tot') { this.lampe(b, dt); return; }
    // Wer ist der Nächste, vor dem man weglaufen muss?
    let G = null, d = 1e9; for (const g of wach) { const l = Math.hypot(g.p.x - b.p.x, g.p.z - b.p.z) / g.mass; if (l < d) { d = l; G = g; } }
    if (b.G) { G = b.G; d = Math.hypot(G.p.x - b.p.x, G.p.z - b.p.z) / G.mass; b.jagdT = (b.jagdT || 0) + dt; if (!G.lebt) { b.G = null; b.auf = 0.8; b.t = 0; } else if (b.art === 'rennt' && (b.jagdT > 1.3 || (b.jagdT > 0.6 && d < 15))) this.stuerzen(b); }
    b.denkT -= dt;
    if (b.art === 'liegt') { b.schwung += (0.35 - b.schwung) * Math.min(1, dt * 5); b.hoch += ((b.G ? 0.8 : 0.3) - b.hoch) * Math.min(1, dt * 4); b.tempo = 0; if (!b.G && b.t > b.auf) { b.art = 'rennt'; b.denkT = 0; } }
    else if (b.art === 'rennt') {
      if (b.denkT <= 0) { b.denkT = zuf(0.3, 0.6); if (b.irrt > 0) { b.irrt -= 0.45; const x = b.zu.p.x - b.p.x, z = b.zu.p.z - b.p.z, l = Math.hypot(x, z); if (l < b.zuR || !b.zu.lebt) b.irrt = 0; b.hin = Math.atan2(x, z) + zuf(-0.3, 0.3); } else if (!b.G && (!G || d > 21) && b.t > 2) { b.art = 'kauert'; b.denkT = zuf(2, 5); } else this.richtung(b, G); }
      b.gier += klemm(winkel((b.hin ?? b.gier) - b.gier), -7 * dt, 7 * dt); b.tempo += ((b.G ? 5.6 : 5) - b.tempo) * Math.min(1, dt * 4); b.schwung += (1 - b.schwung) * Math.min(1, dt * 8); b.hoch += ((d < 14 ? 0.75 : 0) - b.hoch) * Math.min(1, dt * 5);
    } else {   // kauert oder steht: sieht zum Requiem, bis es zu nah kommt oder die Angst siegt
      b.tempo = 0; b.schwung += (0 - b.schwung) * Math.min(1, dt * 6); b.hoch += (0 - b.hoch) * Math.min(1, dt * 5); if (G) b.gier += klemm(winkel(Math.atan2(G.p.x - b.p.x, G.p.z - b.p.z) - b.gier), -3 * dt, 3 * dt);
      if (G && (d < 12 || (b.denkT <= 0 && d < 30))) { b.art = 'rennt'; b.t = 0; b.denkT = 0; } else if (!G && !wach.length && b.denkT <= 0) { b.art = K.G?.lebt ? 'kauert' : 'steht'; b.denkT = 3; }
    }
    b.duck += ((b.art === 'kauert' ? 1 : 0) - b.duck) * Math.min(1, dt * 6); b.kipp += ((b.art === 'liegt' ? 1.4 : b.art === 'rennt' ? 0.2 : 0) - b.kipp) * Math.min(1, dt * (b.art === 'liegt' ? 9 : 5));
    if (b.tempo > 0.05) { b.p.x += Math.sin(b.gier) * b.tempo * dt; b.p.z += Math.cos(b.gier) * b.tempo * dt; for (const s of K.staemme) { const x = b.p.x - s.x, z = b.p.z - s.z, l = Math.hypot(x, z), m = s.r * 1.2 + 0.5; if (l < m && l > 0.01) { b.p.x += x / l * (m - l); b.p.z += z / l * (m - l); } } }
    this.stellung(b); this.lampe(b, dt);
  }
  stellung(b) { b.q.setFromAxisAngle(_y, b.gier).multiply(_q.setFromAxisAngle(_x, b.kipp)); b.p.y = b.kipp > 0.4 ? 0.16 * Math.sin(b.kipp) : 0; }
  // Wohin rennen: weg vom Requiem, nicht gegen Wände, nicht aus dem Kreis hinaus
  richtung(b, G) {
    const K = this.K, weg = G ? Math.atan2(b.p.x - G.p.x, b.p.z - G.p.z) : b.gier, zx = this.mitte.x - b.p.x, zz = this.mitte.z - b.p.z, aussen = klemm((Math.hypot(zx, zz) - this.weit * 0.7) / (this.weit * 0.3)), heim = Math.atan2(zx, zz); let wert = -1e9; _a.set(b.p.x, 0.9, b.p.z);
    for (const o of [0, 0.55, -0.55, 1.15, -1.15, 1.8, -1.8, 2.6]) { const w = weg + o + zuf(-0.2, 0.2), l = freieStrecke(K.welt, _a, _r.set(Math.sin(w), 0, Math.cos(w)), 9, K.haken.ohne), k = Math.cos(o) + Math.min(l, 9) / 5 + aussen * 2.6 * Math.cos(w - heim) + 0.3 * Math.cos(w - b.gier); if (k > wert) { wert = k; b.hin = w; } }
  }
  // Laterne in der rechten Hand; wer gepackt wird, lässt sie fallen, dort brennt sie aus
  lampe(b, dt) {
    if (!(b.glimmt > 0)) return; const lose = b.art === 'gepackt' || b.art === 'faellt' || b.art === 'tot';
    if (lose) { b.faelltLicht = (b.faelltLicht || 0) + dt; b.licht.y = Math.max(0.25, b.licht.y - 9 * b.faelltLicht * dt); if (b.licht.y <= 0.26) b.glimmt = Math.max(0, b.glimmt - dt * 0.3 * (1 + Math.random())); }
    else { const s = Math.sin(b.gier), c = Math.cos(b.gier), l = b.art === 'liegt'; b.licht.set(b.p.x - c * 0.3 + s * (l ? 1.6 : 0.3), l ? 0.3 : b.duck > 0.5 ? 0.35 : 0.85 + Math.abs(Math.sin(b.takt)) * 0.1 * b.schwung, b.p.z + s * 0.3 + c * (l ? 1.6 : 0.3)); }
  }
}
