// Requien fressen Menschen. Hier steht, was dabei zu sehen und zu hören ist: ein Mensch in der Faust, der Biss, was herunterläuft.
// Wann einer frisst, entscheidet gegner.js (art 'mahl', nur wenn man weit weg ist: dann steht er still und der Nacken liegt frei).
// Schneidet man sich nicht aus der Faust, ist man selbst dran (beissen). Dazu das stete Tropfen aus den Wunden am Modell (Knoten Blut_…).
// Clips: Fressen mit fressen: [greift, am Mund, beißt] in Sekunden und beute (Knoten in der Hand), Zubeissen_R ebenso. Fehlt Zubeissen_R,
// führt der Arm allein zum Mund.
import * as T from 'drei';
import { toon } from './stoffe.js?v=r0.5';
import { RUHE } from './ruhe.js?v=r0.5';

const zuf = (a, b) => a + Math.random() * (b - a), _a = new T.Vector3(), _b = new T.Vector3(), _m = new T.Vector3(), _n = new T.Vector3();
const KLEID = { rost: 'leinen', leinen: 'hell', kohle: 'holz' };

export class Fressen {
  constructor(K) {
    this.K = K; this.mahl = null; this.tropfT = 0;
    const f = this.opfer = K.held.klon({ zivil: true, stoff: r => toon(KLEID[r] || r, { figur: true, ton: true }) }); f.huelle.position.set(0, -60, 0); K.szene.add(f.huelle); f.bild(0.016, { tempo: 0, amBoden: true, steigt: false });   // bis zum ersten Bild sichtbar, damit der Stoff schon übersetzt ist
  }
  haltung(...namen) { const n = namen.find(q => this.opfer.clips.has(q)); if (n && this.zeigt !== n) { this.zeigt = n; this.opfer.auftreten(n, { dauer: 0.15 }); } }
  // Wo hineingestopft wird: der Mund, beim Küster der offene Hals
  mund(G, v) { const M = G.M, m = G.mass; if (M.k('Mund')) return M.punkt('Mund', v); if (G.name === 'hoch') { M.punkt('Hals', v); v.y += 2.4 * m; return v; } M.punkt('Kopf', v); return v.set(v.x + Math.sin(G.gier) * 1.9 * m, v.y + 0.7 * m, v.z + Math.cos(G.gier) * 1.9 * m); }
  // Wo der Mensch steckt: Knoten aus den Clipdaten (beute), Ursprung an seiner Hüfte, +y zum Kopf. Die ganz Großen halten ihn mit den
  // Fingerspitzen, der Küster mit links, die Amme mit der Hand, die in der Wand war
  beute(G) { const n = G.angriff?.c?.beute || G.M.daten('Fressen')?.beute; return G.M.k(n) ? n : 'Faust_R'; }
  halten(G, h) { const k = G.M.k(this.beute(G)); k.getWorldPosition(h.position); k.getWorldQuaternion(h.quaternion); h.position.addScaledVector(_b.set(0, 1, 0).applyQuaternion(h.quaternion), -1.05); }
  vorn(G, v, y = 0) { return v.set(Math.sin(G.gier), y, Math.cos(G.gier)).normalize(); }

  // ---------- Er frisst jemanden ----------
  packen(G, laut = 0) {   // laut: in einer Szene, so laut wie aus der Nähe
    const K = this.K, p = G.M.punkt(this.beute(G), _a), d = p.distanceTo(K.brust), nah = laut || 1 / (1 + (d / 60) ** 2); this.mahl = { G, t: 0, los: false, szene: !!laut, v: new T.Vector3() }; this.opfer.huelle.visible = true; this.opfer.huelle.scale.setScalar(1.15); this.haltung('Gepackt', 'Sarg_sitzen');
    K.ton.schrei(nah); K.beben(_b.copy(p).setY(0), 0.5 * G.mass); K.blut.schwall(p, _n.set(0, 1, 0), 0.1, 0.5);
    if (!laut && !G.gelenke && !K.gesagt.frisst) { K.gesagt.frisst = true; const sie = G.name === 'weide' ? 'sie' : 'er'; K.anzeige.zeile(sie === 'sie' ? 'Sie frisst' : 'Er frisst', `Jetzt achtet ${sie} nicht auf dich`); }
  }
  biss(G, nr, laut = 0) {
    const K = this.K, p = this.mund(G, _m), m = G.mass, nah = laut || 1 / (1 + (p.distanceTo(K.brust) / 55) ** 2); K.ton.kauen(m, nah); const heil = G.name === 'amme'; K.blut.schwall(p, this.vorn(G, _n, 0.15), heil ? 0.12 : nr ? 0.4 : 0.8, 0.8 * m); K.ruettle(0.3 * nah);   // die Amme zerbeißt niemanden: er verschwindet durch den Schlitz
    if (nr) return; const q = this.mahl; if (q) { q.los = true; this.opfer.huelle.visible = false; this.mahl = null; }
    if (heil) return;
    K.blut.strahl({ wo: v => this.mund(G, v), hin: v => this.vorn(G, v, -1.4), m: 0.7 * m, kraft: 0.55, dauer: 3.4, takt: 1.1 }); for (let i = 0; i < 3; i++) K.blut.lache(G.p.x + _n.x * zuf(3, 7) * m + zuf(-2, 2), G.p.z + _n.z * zuf(3, 7) * m + zuf(-2, 2), zuf(0.8, 1.9) * m, { y: 0, zeit: 4 });
  }

  // Für eine Szene, ohne Kampf: t = Zeit der Szene, wann = zu dieser Zeit beißt er zu. Danach muss G.neu() ihn wieder hinlegen
  zeigen(G, t, dt, wann) {
    const M = G.M, f = M.daten('Fressen')?.fressen, c = t - wann + (f?.[2] || 0); if (!f) return; const S = this.schau ||= { G, nr: 0 };
    if (!S.da) { S.da = true; M.spiele('Fressen', { blende: 0 }); M.aktion.time = Math.max(0, c); M.kopflicht(1); M.bild(0); } if (c > 0) M.bild(dt);
    if (c >= f[0] && !S.hat) { S.hat = true; this.packen(G, 1); } while (S.nr < 3 && c >= f[2] + S.nr * 0.55) this.biss(G, S.nr++, 1);
  }
  schluss() { const S = this.schau; this.schau = null; if (S) { this.mahl = null; S.G.neu(false); } }

  // ---------- Er frisst dich ----------
  beissen(G) {
    const K = this.K, M = G.M, eigen = M.hat('Zubeissen_R'), d = eigen ? M.daten('Zubeissen_R') : null, zeit = d?.biss ?? d?.fressen?.[2] ?? 0.85, tot = K.herzen <= 2, m = Math.max(0.5, G.mass); let da = false;
    K.griffT = 99; K.anzeige.griff(null); K.anzeige.still(); G.zustand = 'fest'; if (eigen) G.zeige('Zubeissen_R', { neu: true, blende: 0.15 }); else G.zwang = this.mund(G, new T.Vector3());
    this.mund(G, _m); const c = Math.cos(-G.gier), s = Math.sin(-G.gier), rx = (_m.x - G.p.x) / m, rz = (_m.z - G.p.z) / m, x = rx * c + rz * s, z = -rx * s + rz * c, y = (_m.y - G.p.y) / m;
    const q = G.name === 'amme' ? -1 : 1, hq = q < 0 ? 3 : 0;      // die Amme stopft mit rechts vor dem Bauch: von ihrer linken Seite sieht man es
    K.szeneAn([[0, [x - 8 * q, y + 1 + hq, z + 10], [x + 1 * q, y - 2 + hq, z], 46], [zeit, [x - 5.5 * q, y + 0.6 + hq, z + 7.5 + hq], [x, y + hq * 0.3, z], 38], [zeit + 1.4, [x - 5 * q, y - 0.6 + hq, z + 8.5 + hq], [x, y - 0.6 + hq * 0.3, z], 40]], { dauer: zeit + (tot ? 1.35 : 0.14), skipAb: 99, still: false, m,
      bild: t => { K.S.lenker = dt => K.haengen(dt); if (G.zwang) this.mund(G, G.zwang); if (da || t < zeit) return; da = true; this.biss(G, 1); K.blut.schwall(this.mund(G, _m), this.vorn(G, _n, 0.3), 1, m); K.anzeige.spritzen(1); K.besudeln(0.5); K.ton.schrei(0.8); if (tot) { K.gefressen = true; K.herzen = 0; K.verlieren(); } },
      ende: () => { G.zwang = null; K.griffT = 0; G.gegriffen = false; if (!tot) { K.schonT = 0; K.verletzen(this.vorn(G, new T.Vector3(), 0.4), 20, 2); } else { K.haken.an = false; K.S.lenker = dt => K.haengen(dt); }
        const fertig = () => { if (G.lebt && G.zustand === 'fest') { G.zustand = 'ruhe'; G.ende(1.8); } }; if (eigen && G.clip === 'Zubeissen_R' && G.clipT < d.dauer - 0.05) G.M.ende = fertig; else G.zeige('Zerdruecken_R', { neu: true, blende: 0.2, beiEnde: fertig }); } });
  }

  // ---------- je Bild ----------
  bild(dt, fuss) {
    if (!(dt > 0)) return; const K = this.K, q = this.mahl, f = this.opfer;
    if (!q) f.huelle.visible = false; else {
      q.t += dt; const h = f.huelle; if (!q.los && !q.szene && q.G.angriff?.art !== 'mahl') { q.los = true; q.t = 0; q.v.set(zuf(-2, 2), 1, zuf(-2, 2)); this.haltung('Schlaff', 'Sarg_liegen'); h.rotation.set(0, q.G.gier, 0); }   // gestört: er lässt ihn fallen
      if (!q.los) this.halten(q.G, h);
      else if (h.position.y > 0.05) { q.v.y -= 15 * dt; h.position.addScaledVector(q.v, dt); if (h.position.y <= 0.05) { h.position.y = 0.05; K.blut.lache(h.position.x, h.position.z, 1.7, { y: 0, zeit: 2.5 }); K.ton.platschen(0.4); } }
      else if (q.t > 9) { h.visible = false; this.mahl = null; }
      if (h.visible) f.bild(dt, {});
    }
    // Offene Stellen am Körper tropfen immer, je Requiem höchstens drei zugleich
    if ((this.tropfT -= dt) <= 0) {
      this.tropfT = 0.11; for (const G of K.trupp) { if (!G.M.gruppe.visible || G.p.distanceToSquared(fuss) > 8100) continue; const L = G.M.blutKnoten ||= Object.entries(G.M.knoten).filter(([n]) => n.startsWith('Blut_')).map(([, k]) => k); if (!L.length) continue;
        for (let i = 0; i < 2; i++) { const k = L[Math.floor(Math.random() * L.length)], st = k.userData.staerke ?? 0.5; if (Math.random() > st * RUHE.blutF) continue; const p = _a.setFromMatrixPosition(k.matrixWorld), r = zuf(0.03, 0.07) * Math.sqrt(G.mass); K.blut.tropfen(p.x + zuf(-0.2, 0.2), p.y, p.z + zuf(-0.2, 0.2), zuf(-0.4, 0.4), -0.6, zuf(-0.4, 0.4), r, r * zuf(3, 10), 3, { fleck: Math.random() < 0.3 ? zuf(0.3, 0.8) * G.mass : 0, faden: 0.6 }); } }
    }
  }
  leer() { this.mahl = null; this.schau = null; for (const G of Object.values(this.K.riesen)) G.zwang = null; this.K.gefressen = false; }
}
