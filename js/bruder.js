// Was am Bruder nicht im Modell steckt: drei lebende Stränge vom Nacken hinauf ins aufgerissene Herz, die Fruchthülle, in der er schläft, und das
// Seil an dem Haken, den er wirft. Die Regeln stehen in gegner.js (straenge), Szenen in aeternaszenen.js, Mund, Maske und Haken in riese.js.
import * as T from 'drei';
import { Schlauch } from './schlauch.js?v=r0.7';

const zuf = (a, b) => a + Math.random() * (b - a), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = u => u * u * (3 - 2 * u), _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3(), _n = new T.Vector3();
const WEIT = 92, NACH = 5, TRIFFT = 2.6, ZURUECK = 0.55, HAEUTE = 7;   // so weit fliegt der Haken (m), so weit übers Ziel hinaus, so nah muss man ihm kommen, so lange (s) reißt er ihn zurück

export class Teile {
  // oben = drei Punkte unten am Herzen, fleisch = Stoff der Welt
  constructor(K, G, { oben, fleisch }) {
    this.K = K; this.G = G; this.beulT = 1; this.paar = G.paar; this.t = 0; this.hoch = 0; this.gross = 1; this.fliegt = null; this.erst = true;
    this.straenge = G.paar.map((n, i) => { const a = new T.Vector3(oben[i].x, 60, oben[i].z), s = new Schlauch(K.szene, fleisch, { a, b: oben[i], r: 1.25, durch: 1.5, glieder: 18, dick: u => 0.95 + 0.5 * u }); s.knoten = n + '_Ende'; G.M.strangOben(n.slice(-1), oben[i]); return s; });
    this.von = new T.Vector3(0, -50, 0); this.p = new T.Vector3(0, -52, 0); this.vor = new T.Vector3(); this.start = new T.Vector3(); this.zu = new T.Vector3(); this.hin = new T.Vector3();
    this.seil = new Schlauch(K.szene, fleisch, { a: this.von, b: this.p, r: 0.4, durch: 0.5, glieder: 14, seiten: 5 });
    // Die Hülle: sieben Häute, oben zusammengewachsen. Sie steht da, solange er schläft, und klafft im Auftritt von unten auf
    this.haeute = Array.from({ length: HAEUTE }, (_, i) => {
      const n = 6.2832 / HAEUTE, g = new T.SphereGeometry(1, 9, 22, i * n, n * 0.985, 0.06, 2.95), p = g.attributes.position, t = new Float32Array(p.count * 4);
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), w = Math.atan2(z, x), r = 1 + 0.05 * Math.sin(w * 9 + y * 4) + 0.035 * Math.sin(y * 17 + w * 3), h = 0.36 + 0.08 * Math.sin(w * 13 + y * 8) + 0.05 * y; p.setXYZ(k, x * r * 9.3, (y - 0.94) * 10.4, z * r * 9.9); t.set([h, h, h, 0], k * 4); }
      g.setAttribute('ton', new T.BufferAttribute(t, 4)); g.computeVertexNormals(); const o = new T.Mesh(g, fleisch); o.frustumCulled = false; o.position.set(0, -80, 0); o.userData = { w: (i + 0.5) * n, z: 0.6 + (i * 0.37 % 1) * 0.6 }; K.szene.add(o); return o;
    });
    this.mitte = new T.Vector3();
  }
  ab(name) { return this.G.zone(name).zustand === 'zerschlagen'; }
  heilen() { for (const s of this.straenge) if (s.lose) s.heil(); this.einholen(); }
  einholen() { if (this.fliegt) this.G.M.hakenFlug(this.fliegt, null); this.fliegt = null; }
  // Ein Strang ist durch: unten blutet er aus dem Nacken, oben schleudert er aus
  kappen(name) {
    const K = this.K, i = this.paar.indexOf(name), s = this.straenge[i], m = this.G.mass; if (!s || s.lose) return; s.kappen(0, _a.set(zuf(-14, 14), 16, zuf(-14, 14)));
    K.blut.strahl({ wo: v => v.copy(s.ende), hin: v => v.set(zuf(-0.4, 0.4), -1, zuf(-0.4, 0.4)), m: 1.7, kraft: 0.9, dauer: 4.5, takt: 1.3 }); const n = 'Blut_' + name, q = name.endsWith('L') ? 1.2 : name.endsWith('R') ? -1.2 : 3.1; K.blut.strahl({ wo: v => this.G.M.punkt(n, v), hin: v => v.set(Math.sin(this.G.gier + q) * 0.45, 1, Math.cos(this.G.gier + q) * 0.45), m, kraft: 1, dauer: 6, takt: 1.1 }); K.ton.fleisch(1, 1.6); K.ton.platschen(1); K.ton.schrei(0.7);
    // Wer gerade darin nach unten rutschte, fällt heraus
    for (let k = 0; k < 2; k++) { const b = K.bewohner.neuer(s.ende.x, s.ende.z, 'steht'); if (!b) break; b.p.copy(s.ende).add(_b.set(zuf(-1.5, 1.5), k * 2.5, zuf(-1.5, 1.5))); K.bewohner.fallenLassen(b, true); }
  }
  bild(dt) {
    const G = this.G, da = G.M.gruppe.visible || this.erst; this.t += dt;
    for (const s of this.straenge) { s.netz.visible = da; if (!da) continue; if (!s.lose) { G.M.punkt(s.knoten, s.a); s.durch = klemm(60 - s.a.distanceTo(s.b), 0, 40) * 0.05 + 0.4; } s.bild(dt); }
    // Sie füttern ihn, ob er will oder nicht: Beulen rutschen hinunter
    if (da && G.lebt && (this.beulT -= dt) <= 0) { this.beulT = zuf(0.7, 1.5); const L = this.straenge.filter(s => !s.lose); if (L.length) L[Math.floor(Math.random() * L.length)].beule(zuf(1.9, 2.8), zuf(0.8, 1.35)); }
    if (this.fliegt && G.angriff?.art !== 'wurf') this.einholen(); this.seil.netz.visible = !!this.fliegt || this.erst; if (this.fliegt) { G.M.punkt('Werfer_' + this.fliegt, this.von); this.seil.bild(dt); }
    this.huelle(da); this.erst = false;
  }
  huelle(da) {
    const G = this.G, m = G.groesse, r = G.clip === 'Auftritt' ? G.M.zeit - G.M.daten('Auftritt').kokon : -1, an = da && (G.clip === 'Schlafen' || (G.clip === 'Auftritt' && r < 3.6));
    if (an && r < 0) { G.M.punkt('Becken', this.mitte); this.mitte.x += Math.sin(G.gier) * 4.6 * m; this.mitte.z += Math.cos(G.gier) * 4.6 * m; this.mitte.y += 9.2 * m + this.hoch; }
    const schlag = Math.max(0, Math.sin(this.t * 4.2)) ** 3 * 0.014 + (r > -1.3 && r < 0 ? 0.035 * Math.abs(Math.sin(this.t * 19)) : 0);                              // er strampelt, bevor sie reißt
    for (const o of this.haeute) { o.visible = an || this.erst; if (!an) continue; const u = o.userData, k = r > 0 ? weich(klemm(r / 0.8 * u.z)) : 0, f = Math.max(0, r - 1.1 - 0.5 * u.z), p = r < 0 ? schlag : 0; o.position.copy(this.mitte); o.position.y += 13 * f * f; o.quaternion.setFromAxisAngle(_b.set(Math.sin(u.w), 0, -Math.cos(u.w)), 0.05 * k * Math.sin(this.t * 3 + u.w) - (0.42 + 0.2 * u.z) * k); o.scale.set(1 + p, 1 - 0.45 * weich(klemm((r - 0.3) / 1.1)), 1 + p).multiplyScalar(m * this.gross); }
  }
  platzen() { const K = this.K, m = this.G.mass; K.ton.reissen(1); K.ton.fleisch(1, 2.2); K.ton.platschen(1); K.ruettle(1); for (let i = 0; i < HAEUTE; i++) { const w = i / HAEUTE * 6.283; K.blut.schwall(_a.copy(this.mitte).add(_b.set(Math.sin(w) * 5 * m, -15 * m, Math.cos(w) * 5 * m)), _n.set(Math.sin(w), 0.1, Math.cos(w)), 0.8, 1.8); } K.blut.lache(this.mitte.x, this.mitte.z, 15, { y: 0, zeit: 2 }); }
  // Angriff 'wurf', je Schritt: A.von = er lässt los, A.bis = der Haken schlägt ein, zieht = er reißt ihn zurück. Trifft auf dem Hin- und auf dem Rückweg
  wurf(G, A, dt) {
    const K = this.K, z = A.c.zieht, hand = G.M.punkt('Werfer_' + A.s, _a), f = K.brust; if (A.t < A.von || A.aus) return;
    if (!A.los) { A.los = true; this.fliegt = A.s; this.start.copy(hand); const l = _b.subVectors(A.ziel, hand).length(); this.zu.copy(hand).addScaledVector(_b.divideScalar(l || 1), Math.min(WEIT, l + NACH)); this.zu.y = Math.max(0.6, this.zu.y); this.hin.subVectors(this.zu, hand).normalize(); this.p.copy(hand); this.von.copy(hand); this.seil.stellen(); K.ton.wucht(); K.ton.zischen(); }
    this.vor.copy(this.p);
    if (A.t < A.bis) this.p.lerpVectors(this.start, this.zu, (A.t - A.von) / (A.bis - A.von));
    else if (A.t < z) { this.p.copy(this.zu); if (!A.sitzt) { A.sitzt = true; K.ton.tritt(this.zu.distanceTo(f) / 0.8); for (let i = 0; i < 14; i++) K.fx.ballen(this.zu.x, this.zu.y, this.zu.z, zuf(-7, 7), zuf(1, 7), zuf(-7, 7), zuf(0.5, 1.2), zuf(0.6, 1.2), { a: 0.6, f: [0.3, 0.2, 0.16], wachs: 1.8 }); } }
    else { const u = (A.t - z) / ZURUECK; if (!A.reisst) { A.reisst = true; K.ton.zischen(); } this.p.lerpVectors(this.zu, hand, weich(klemm(u))); if (u >= 1) { A.aus = true; this.einholen(); return; } }
    G.M.hakenFlug(A.s, this.p, this.hin); if (A.getroffen) return;
    _c.subVectors(this.p, this.vor); const u = klemm(_b.subVectors(f, this.vor).dot(_c) / Math.max(1e-4, _c.lengthSq())); if (_c.multiplyScalar(u).add(this.vor).distanceTo(f) > TRIFFT) return;
    // Er zieht einen mit: immer zu sich hin
    if (K.verletzen(_n.subVectors(hand, f).setY(0).normalize(), 24)) { A.getroffen = true; K.ton.fleisch(0.6, 1); }
  }
}
