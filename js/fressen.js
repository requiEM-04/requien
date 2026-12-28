// Requien fressen Menschen. Hier steht, was dabei zu sehen und zu hören ist: ein Mensch in der Faust, der Biss, was herunterfällt.
// Wen und wann, entscheidet gegner.js (jagd, dann der Angriff 'mahl'): das Requiem achtet so lange nur auf ihn und der Nacken liegt frei. Wer
// es dabei schneidet, rettet ihn. Die Menschen selbst (bewohner.js) laufen, stolpern und liegen da, bis die Hand sie greift.
// Schneidet man sich nicht aus der Faust, ist man selbst dran (beissen). Dazu das stete Tropfen aus den Wunden am Modell (Knoten Blut_…).
// Clips (userData, Zeiten in s): Fressen, Fressen_2 … mit fressen: [greift, am Mund, beißt, lässt fallen], beute = Knoten in der Hand, mund =
// Knoten, wo gefressen wird. Für mehrere: opfer: [{ knoten, greift, biss, faellt, ganz, teilt: [t, knoten, biss] }, …]. ganz = nichts bleibt
// übrig, rest: 'weg' = auch die Beine verschwinden im Maul (bei faellt), teilt = er reißt ihn entzwei, quetscht: [von, bis] = es läuft aus ihm heraus, fliesst: [von, bis] = es läuft unten am Knoten Ausfluss
// wieder heraus (Küster). Zubeissen_R ebenso; fehlt es, führt der Arm allein zum Mund.
import * as T from 'drei';
import { toon } from './stoffe.js?v=r0.7';
import { RUHE } from './ruhe.js?v=r0.7';
import { Darm } from './darm.js?v=r0.7';

const zuf = (a, b) => a + Math.random() * (b - a), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = u => u * u * (3 - 2 * u), VOR = 0.2, _a = new T.Vector3(), _b = new T.Vector3(), _m = new T.Vector3(), _n = new T.Vector3(), _q = new T.Quaternion();
const SPRITZT = { 'vier/Fressen_2': [4.9, 5.8] };   // schüttelt sich trocken
const KLEID = { rost: 'leinen', leinen: 'hell', kohle: 'holz' }, NAH = 42, UNTEN = new T.Vector3(0, -1, 0);   // bis NAH m ist der Gepackte eine richtige Figur, dahinter reicht sein Platz in bewohner.js

export class Fressen {
  constructor(K) {
    this.K = K; this.mahle = []; this.tropfT = 0;
    // Zwei richtige Figuren für die, die gerade in Händen und Mäulern stecken (die zweite für den abgerissenen Oberkörper)
    this.puppen = [0, 1].map(() => {
      const f = K.held.klon({ zivil: true, stoff: r => toon(KLEID[r] || r, { figur: true, ton: true }) }); f.huelle.position.set(0, -60, 0); K.szene.add(f.huelle); f.bild(0.016, { tempo: 0, amBoden: true, steigt: false });   // bis zum ersten Bild sichtbar, damit der Stoff schon übersetzt ist
      return { f, b: null, t: 0, mass: 1, halb: 0, zeigt: '', oben: f.k('Spine1'), leib: f.k('Body'), beine: [f.k('UpperLegL'), f.k('UpperLegR')], darm: new Darm(K.szene, toon('fleisch', { muster: 'fleisch' })) };
    });
  }
  get frei() { return !this.mahle.length; }
  // Wo hineingestopft wird
  mund(G, v, name = 'Mund') { const M = G.M, m = G.mass; if (M.k(name)) return M.punkt(name, v); M.punkt('Kopf', v); return v.set(v.x + Math.sin(G.gier) * 1.9 * m, v.y + 0.7 * m, v.z + Math.cos(G.gier) * 1.9 * m); }
  vorn(G, v, y = 0) { return v.set(Math.sin(G.gier), y, Math.cos(G.gier)).normalize(); }
  nah(p, laut, weit = 60) { return laut || 1 / (1 + (p.distanceTo(this.K.brust) / weit) ** 2); }

  // ---------- Ein Mahl ----------
  // c = Daten des Clips, wer = Bewohner, der schon daliegt. laut: in einer Szene, so laut wie aus der Nähe
  beginnen(G, c, wer = null, laut = 0) {
    const [greift, , biss, faellt] = c.fressen, L = c.opfer || [{ greift, biss, faellt, ganz: c.ganz }];
    const q = { G, c, laut, t: 0, mund: c.mund || 'Mund', opfer: L.map((o, i) => ({ knoten: c.beute || 'Faust_R', greift, biss, faellt, ganz: c.ganz, ...o, b: i ? null : wer, nr: 0 })), quetscht: c.quetscht, fliesst: c.fliesst, spritzt: SPRITZT[G.name + '/' + G.clip] }; this.mahle.push(q); return q;
  }
  // t = Zeit im Clip. Gibt true zurück, sobald der Erste gebissen ist
  schritt(q, t) {
    const K = this.K, G = q.G, m = G.mass, dt = klemm(t - q.t, 0, 0.05); q.t = t;
    for (const o of q.opfer) {
      if (!o.da && o.b && !o.von && t >= o.greift - VOR && t < o.greift) { o.von = { p: o.b.p.clone(), q: o.b.q.clone() }; K.bewohner.packen(o.b); }   // die Hand liegt schon über ihm: er rutscht hinein
      if (!o.da && t >= o.greift) { o.da = true; o.b ||= K.bewohner.neuer(G.p.x, G.p.z, 'steht'); if (!o.b) { o.nr = 9; continue; } K.bewohner.packen(o.b); this.gepackt(q, o); }
      if (o.teilt && !o.riss && o.da && o.b && t >= o.teilt[0]) this.reissen(q, o);
      if (o.b2 && !o.weg2 && t >= o.teilt[2]) { o.weg2 = true; o.b2.art = 'weg'; o.b2.versteckt = false; if (Math.abs(o.teilt[2] - o.biss) > 0.1) this.biss(q, 0, false); }
      while (o.nr < 4 && t >= o.biss + o.nr * 0.55) this.biss(q, o.nr++, o);
      if (o.b?.halb === 2 && !o.los && t >= (o.faellt ?? 1e9)) { o.los = true; if (o.rest === 'weg') { o.b.art = 'weg'; o.b.versteckt = false; o.b = null; this.biss(q, 1); } else K.bewohner.fallenLassen(o.b, false); }
    }
    if (q.quetscht && t >= q.quetscht[0] && t < q.quetscht[1]) { const o = q.opfer[0], p = o.b?.art === 'gepackt' ? this.mitte(o.b, _a) : G.M.punkt(o.knoten, _a); if (!q.saft) { q.saft = true; K.ton.reissen(this.nah(p, q.laut)); K.ton.schrei(this.nah(p, q.laut)); } K.blut.guss(p, dt, 0.75 * Math.sqrt(m), 95, -5); if (Math.random() < dt * 5) K.blut.schwall(this.mund(G, _m, q.mund), this.vorn(G, _n, 0.6), 0.1, 0.8 * m); }
    if (q.spritzt && t >= q.spritzt[0] && t < q.spritzt[1] && t >= (q.spritzT || 0)) { q.spritzT = t + 0.09; const w = zuf(0, 6.283); K.blut.schwall(this.mund(G, _m, q.mund), _n.set(Math.sin(w), 0.35, Math.cos(w)), 0.45, 1.2 * m); }
    if (q.fliesst && t >= q.fliesst[0] && t < q.fliesst[1] && G.M.k('Ausfluss')) this.ausfluss(q, t, dt);
    return q.opfer[0].nr > 0;
  }
  gepackt(q, o) {
    const K = this.K, G = q.G, p = G.M.punkt(o.knoten, _a), nah = this.nah(p, q.laut); K.ton.schrei(nah); K.beben(_b.copy(p).setY(0), (o.knoten === 'Beute_M' ? 1 : 0.5) * G.mass); if (o.knoten === 'Beute_M') K.ton.wucht(); K.blut.schwall(p, this.vorn(G, _n, 0.3), 0.1, 0.4);
    if (!q.laut && !G.gelenke && !K.gesagt.frisst) { K.gesagt.frisst = true; const sie = G.name === 'weide' ? 'sie' : 'er'; K.anzeige.zeile(sie === 'sie' ? 'Sie frisst' : 'Er frisst', `Jetzt achtet ${sie} nicht auf dich`); }
  }
  // Er zieht ihn auseinander: der Oberkörper bleibt in der anderen Hand
  reissen(q, o) {
    const K = this.K, G = q.G, m = Math.max(0.6, G.mass); o.riss = true; const p = G.M.punkt(o.knoten, _a), nah = this.nah(p, q.laut), b2 = o.b2 = K.bewohner.neuer(p.x, p.z, 'steht'); o.b.halb = 2; K.bewohner.zaehlen(o.b); o.b.gezaehlt = true; if (b2) { b2.gezaehlt = true; b2.glimmt = 0; b2.halb = 3; b2.art = 'gepackt'; b2.hoch = 0.6; b2.stumm = true; }
    K.ton.reissen(nah); K.ton.schrei(nah); K.blut.schwall(p, this.vorn(G, _n, 0.1), 1, m); K.blut.schwall(p, _n.negate(), 1, m); K.ruettle(0.5 * nah); K.bewohner.brocken(p, 10, 4, true); for (const n of [o.knoten, o.teilt[1]]) K.blut.strahl({ wo: v => G.M.punkt(n, v), hin: v => v.copy(UNTEN), m: 0.6 * G.mass, kraft: 0.6, dauer: 2.4, takt: 1.2 });
  }
  // Es schlägt beim Fressen auf den Boden: mit dem Maul samt Beute (Novize, Büßer, Küster) oder mit den Fäusten
  schlag(G, t) {
    const K = this.K, m = G.mass, q = this.mahle.find(x => x.G === G), o = q?.opfer[0], p = this.mund(G, _m, q?.mund), maul = p.y < 5 * m; if (!maul) p.copy(G.p).addScaledVector(this.vorn(G, _n), 2.6 * m); p.y = 0; K.beben(p, 0.8 * m); if (G.lebt) K.bewohner.tritt(p, 1.5 * m);
    if (!maul || !o?.da || t < o.greift + 0.2) return; const nah = this.nah(p, q.laut); K.ton.platschen(nah); K.ton.reissen(0.6 * nah); K.blut.schwall(_a.copy(p).setY(0.6), _n.set(zuf(-0.6, 0.6), 0.9, zuf(-0.6, 0.6)), 0.7, 1.1 * m); K.bewohner.brocken(_a, 6, 4, true); K.blut.lache(p.x, p.z, zuf(1.4, 2.2) * m, { y: 0, zeit: 0.6 });
  }
  // nr 0 = der Biss, danach kaut es nach
  biss(q, nr, o) {
    const K = this.K, G = q.G, p = this.mund(G, _m, q.mund), m = G.mass, nah = this.nah(p, q.laut, 55), heil = G.name === 'amme'; K.ton.kauen(m, nah); K.blut.schwall(p, this.vorn(G, _n, 0.15), heil ? 0.12 : nr ? 0.4 : 0.8, 0.8 * m); K.ruettle(0.3 * nah);   // die Amme zerbeißt niemanden: er verschwindet durch den Schlitz
    if (nr) { if (!heil && nr < 3) K.bewohner.brocken(p, 5, 2, true); if (nr === 3) K.ton.schlucken(m, nah); return; }
    if (o?.b) { const b = o.b; if (!b.gezaehlt) { K.bewohner.zaehlen(b); b.gezaehlt = true; } if (o.ganz || heil || o.faellt == null) { b.art = 'weg'; b.versteckt = false; o.b = null; } else { b.halb = 2; K.blut.strahl({ wo: v => v.copy(b.p).addScaledVector(_b.set(0, 1, 0).applyQuaternion(b.q), 1), hin: v => v.set(0, -0.6, 0).add(this.vorn(G, _b)), m: 0.5 * m, kraft: 0.5, dauer: 2.2, takt: 1.6 }); } }
    if (heil) return; K.bewohner.brocken(p, 12, 3.5); K.ton.reissen(nah * 0.7);
    if (!q.fliesst) K.blut.strahl({ wo: v => this.mund(G, v, q.mund), hin: v => this.vorn(G, v, -1.4), m: 0.7 * m, kraft: 0.55, dauer: 3.4, takt: 1.1 }); this.vorn(G, _n); for (let i = 0; i < 3; i++) K.blut.lache(G.p.x + _n.x * zuf(3, 7) * m + zuf(-2, 2), G.p.z + _n.z * zuf(3, 7) * m + zuf(-2, 2), zuf(0.8, 1.9) * m, { y: 0, zeit: 4 });
  }
  // Küster: was oben in den Kopf geht, kommt unten wieder heraus, erst als Schwall, dann in Brocken
  // Hält er den Kopf dabei über den eigenen Hals (Fressen_2), trinkt er es wieder
  ausfluss(q, t, dt) {
    const K = this.K, G = q.G, m = G.mass, p = G.M.punkt('Ausfluss', _a), [a, b] = q.fliesst, nah = this.nah(p, q.laut), u = weich(klemm((t - a) * 2.5)) * weich(klemm((b - t) * 1.4)), h = G.M.punkt('Hals', _b), duenn = G.name === 'bruder' ? 0.45 : 1, trinkt = G.name === 'hoch' && h && Math.hypot(h.x - p.x, h.z - p.z) < 3 * m && p.y > h.y + 2 * m, tief = trinkt ? Math.max(0.5, p.y - h.y - 2.5 * m) : 0;
    if (!q.laeuft) { q.laeuft = true; q.brockT = 0; K.blut.schwall(p, this.vorn(G, _n, -0.6), 0.6, m); K.ton.reissen(nah); }
    K.blut.guss(p, dt, 1.25 * m * duenn * (0.4 + 0.6 * u), 180 * duenn * u, -6, trinkt ? (Math.sqrt(36 + 30 * tief) - 6) / 15 : 3);
    if (t < q.brockT) return; q.brockT = t + zuf(0.22, 0.42); if (Math.random() < 0.6) K.ton.platschen(0.5 * nah);
    if (trinkt) { h.y += 4 * m; K.blut.schwall(h, this.vorn(G, _n, 0.8), 0.05, 0.6 * m); if (!q.trank) { q.trank = true; K.ton.schlucken(m, nah); } } else { K.bewohner.brocken(p, 4, 1.2, true); K.blut.lache(p.x + zuf(-1.4, 1.4) * m, p.z + zuf(-1.4, 1.4) * m, zuf(0.8, 1.7) * m, { y: 0, zeit: 1.5 }); }
  }
  // Gestört: die Faust geht auf. Vor dem Mund kommt er noch davon
  stoeren(q) {
    const K = this.K; let frei = 0; for (const o of q.opfer) { const b = o.b; if (!b || o.los) continue; if (!o.da) K.bewohner.loslassen(b); else if (b.halb) K.bewohner.fallenLassen(b, false); else { frei++; K.bewohner.loslassen(b, true); } if (o.b2 && !o.weg2) K.bewohner.fallenLassen(o.b2, false); }
    if (frei && !q.laut) { K.gerettet(frei); }
  }

  // Für eine Szene, ohne Kampf: t = Zeit der Szene, wann = zu dieser Zeit beißt er zu. Danach muss G.neu() ihn wieder hinlegen
  zeigen(G, t, dt, wann) {
    const M = G.M, d = M.daten('Fressen'), f = d?.fressen, c = t - wann + (f?.[2] || 0); if (!f) return; const S = this.schau ||= { G, q: this.beginnen(G, d, null, 1) };
    if (!S.da) { S.da = true; M.spiele('Fressen', { blende: 0 }); M.aktion.time = Math.max(0, c); M.kopflicht(1); M.bild(0); } if (c > 0) M.bild(dt); this.schritt(S.q, c);
  }
  // Gleich nach dem Erwachen, vor aller Augen (auftritt.js): einer liegt genau dort, wo die Hand zugreift. Gibt das Mahl zurück
  vorfuehren(G, m, tempo) {
    const K = this.K, s = Math.sin(G.gier), c = Math.cos(G.gier), h = m.hand, x = G.p.x + (h.x * c + h.z * s) * G.mass, z = G.p.z + (h.z * c - h.x * s) * G.mass, b = K.bewohner.hier.filter(q => q.p.distanceTo(K.S.fuss) > 6).sort((p, q) => Math.hypot(p.p.x - x, p.p.z - z) - Math.hypot(q.p.x - x, q.p.z - z))[0] || K.bewohner.neuer(x, z); if (!b) return null;
    b.p.set(x, 0, z); K.bewohner.stuerzen(b); b.G = G; b.gier = G.gier + m.quer + zuf(-0.5, 0.5); b.kipp = 1.4; G.zeige(m.name, { neu: true, blende: 0.4, tempo }); return this.beginnen(G, m.c, b, 1);
  }
  schluss() { const S = this.schau; this.schau = null; if (S) { this.raeumen(S.q); S.G.neu(false); } }
  // Die Szene ist vorbei oder übersprungen: wer noch in der Hand steckt, ist weg, die Reste bleiben liegen
  beenden(q) { for (const o of q.opfer) for (const b of [o.b, o.b2]) if (b && (b.art === 'gepackt' || b.G === q.G)) { if (!b.gezaehlt) this.K.bewohner.zaehlen(b); b.art = 'weg'; b.G = null; b.versteckt = false; } this.mahle = this.mahle.filter(x => x !== q); }
  raeumen(q) { for (const o of q.opfer) for (const b of [o.b, o.b2]) if (b) { b.art = 'weg'; b.versteckt = false; b.glimmt = 0; } this.mahle = this.mahle.filter(x => x !== q); }

  // ---------- Er frisst dich ----------
  beissen(G) {
    const K = this.K, M = G.M, eigen = M.hat('Zubeissen_R'), d = eigen ? M.daten('Zubeissen_R') : null, zeit = d?.biss ?? d?.fressen?.[2] ?? 0.85, tot = K.herzen <= 2, m = Math.max(0.5, G.mass), mund = d?.mund; let da = false;
    K.griffT = 99; K.anzeige.griff(null); K.anzeige.still(); G.zustand = 'fest'; if (eigen) G.zeige('Zubeissen_R', { neu: true, blende: 0.15 }); else G.zwang = this.mund(G, new T.Vector3());
    this.mund(G, _m, mund); const c = Math.cos(-G.gier), s = Math.sin(-G.gier), rx = (_m.x - G.p.x) / m, rz = (_m.z - G.p.z) / m, x = rx * c + rz * s, z = -rx * s + rz * c, y = (_m.y - G.p.y) / m;
    const q = G.name === 'amme' ? -1 : 1, hq = q < 0 ? 3 : 0;      // die Amme stopft mit rechts vor dem Bauch: von ihrer linken Seite sieht man es
    K.szeneAn([[0, [x - 8 * q, y + 1 + hq, z + 10], [x + 1 * q, y - 2 + hq, z], 46], [zeit, [x - 5.5 * q, y + 0.6 + hq, z + 7.5 + hq], [x, y + hq * 0.3, z], 38], [zeit + 1.4, [x - 5 * q, y - 0.6 + hq, z + 8.5 + hq], [x, y - 0.6 + hq * 0.3, z], 40]], { dauer: zeit + (tot ? 1.35 : 0.14), skipAb: 99, still: false, m,
      bild: t => { K.S.lenker = dt => K.haengen(dt); if (G.zwang) this.mund(G, G.zwang); if (da || t < zeit) return; da = true; this.biss({ G, mund: mund || 'Mund' }, 1); K.blut.schwall(this.mund(G, _m, mund), this.vorn(G, _n, 0.3), 1, m); K.anzeige.spritzen(1); K.besudeln(0.5); K.ton.schrei(0.8); if (tot) { K.gefressen = true; K.herzen = 0; K.verlieren(); } },
      ende: () => { G.zwang = null; K.griffT = 0; G.gegriffen = false; if (!tot) { K.schonT = 0; K.verletzen(this.vorn(G, new T.Vector3(), 0.4), 20, 2); } else { K.haken.an = false; K.S.lenker = dt => K.haengen(dt); }
        const fertig = () => { if (G.lebt && G.zustand === 'fest') { G.zustand = 'ruhe'; G.ende(1.8); } }; if (eigen && G.clip === 'Zubeissen_R' && G.clipT < d.dauer - 0.05) G.M.ende = fertig; else G.zeige('Zerdruecken_R', { neu: true, blende: 0.2, beiEnde: fertig }); } });
  }

  // ---------- je Bild ----------
  // In der Faust: Ursprung des Knotens an der Hüfte, +y zum Kopf
  halten(G, b, knoten) { const k = G.M.k(knoten) || G.M.k('Faust_R'); k.getWorldPosition(b.p); k.getWorldQuaternion(b.q); b.p.addScaledVector(_b.set(0, 1, 0).applyQuaternion(b.q), -0.95); }
  ablegen(P) { if (P.b) P.b.versteckt = false; P.b = null; P.halb = 0; }
  puppe(P, dt) {
    const b = P.b, h = P.f.huelle, nah = !!b && (!!this.schau || b.p.distanceTo(this.K.kam.k.position) < NAH); h.visible = nah; if (b) b.versteckt = nah; if (!nah) { P.darm.weg(); return; }
    const g = 1.15 + 0.32 * klemm(P.mass - 0.7, 0, 1.2) * Math.min(1, b.art === 'liegt' ? 0 : (P.t += dt) * 1.4), n = b.halb || (b.art === 'faellt' && !b.lebt) ? 'Schlaff' : 'Gepackt'; h.scale.setScalar(g); h.position.copy(b.p); h.quaternion.copy(b.q);   // in großen Händen etwas größer, sonst sieht man ihn auf dem Handy nicht
    if (P.zeigt !== n && P.f.clips.has(n)) { P.zeigt = n; P.f.auftreten(n, { dauer: 0.15 }); } P.f.bild(dt, {}); P.oben.scale.setScalar(b.halb === 2 ? 0.012 : 1); for (const k of P.beine) k.scale.setScalar(b.halb === 3 ? 0.012 : 1);
    if (!b.halb) { P.darm.weg(); return; } h.updateMatrixWorld(true); (b.halb === 2 ? P.oben : P.leib).getWorldPosition(_a); if (P.halb !== b.halb) { P.halb = b.halb; P.darm.legen(_a); } P.darm.bild(dt, _a, g);
  }
  mitte(b, v) { return v.set(0, 1, 0).applyQuaternion(b.q).add(b.p); }
  bild(dt, fuss) {
    if (!(dt > 0)) return; const K = this.K, L = [];
    for (let i = this.mahle.length - 1; i >= 0; i--) {
      const q = this.mahle[i], G = q.G; if (!q.laut && G.angriff?.mahl !== q) { this.stoeren(q); this.mahle.splice(i, 1); continue; }
      for (const o of q.opfer) {
        if (o.b && !o.los && (o.da || o.von)) { this.halten(G, o.b, o.knoten); if (!o.da) { const u = weich(klemm(1 - (o.greift - q.t) / VOR)); o.b.p.lerpVectors(o.von.p, _a.copy(o.b.p), u); o.b.q.slerpQuaternions(o.von.q, _q.copy(o.b.q), u); } L.push([o.b, G]); }
        else if (o.b && q.laut && o.b.art === 'liegt') L.push([o.b, G]);   // in der Szene ist er schon am Boden eine richtige Figur
        if (o.b2 && !o.weg2) { this.halten(G, o.b2, o.teilt[1]); L.push([o.b2, G]); }
      }
    }
    // Wer aus der Nähe zu sehen ist, wird eine richtige Figur, bis er weg ist oder ausgefallen hat
    for (const P of this.puppen) if (P.b && P.b.art !== 'faellt' && !L.some(e => e[0] === P.b)) this.ablegen(P);
    for (const [b, G] of L) if (!this.puppen.some(P => P.b === b)) { const P = this.puppen.find(P => !P.b) || this.puppen.find(P => P.b.art === 'faellt'); if (!P) break; this.ablegen(P); P.b = b; P.t = 0; P.halb = 0; P.mass = G.mass; }
    for (const P of this.puppen) this.puppe(P, dt);
    // Offene Stellen am Körper tropfen immer, je Requiem höchstens drei zugleich
    if ((this.tropfT -= dt) <= 0) {
      this.tropfT = 0.11; for (const G of K.trupp) { if (!G.M.gruppe.visible || G.p.distanceToSquared(fuss) > 8100) continue; const L = G.M.blutKnoten ||= Object.entries(G.M.knoten).filter(([n]) => n.startsWith('Blut_')).map(([, k]) => k); if (!L.length) continue;
        for (let i = 0; i < 2; i++) { const k = L[Math.floor(Math.random() * L.length)], st = k.userData.staerke ?? 0.5; if (Math.random() > st * RUHE.blutF) continue; const p = _a.setFromMatrixPosition(k.matrixWorld), r = zuf(0.03, 0.07) * Math.sqrt(G.mass); K.blut.tropfen(p.x + zuf(-0.2, 0.2), p.y, p.z + zuf(-0.2, 0.2), zuf(-0.4, 0.4), -0.6, zuf(-0.4, 0.4), r, r * zuf(3, 10), 3, { fleck: Math.random() < 0.3 ? zuf(0.3, 0.8) * G.mass : 0, faden: 0.6 }); } }
    }
  }
  leer() { this.mahle.length = 0; this.schau = null; for (const P of this.puppen) { this.ablegen(P); this.puppe(P, 0); } for (const G of Object.values(this.K.riesen)) G.zwang = null; this.K.gefressen = false; }
}
