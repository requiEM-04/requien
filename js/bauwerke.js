// Bauwerke (v0.10): Häuser, Dächer, Fenster und Dach-Zeug für die Turm-Stadt, zusammengesetzt aus dem Baukasten.
// Nur Bild; die festen Formen (Physik) legt die Karte an, damit Wege und Sprungweiten unabhängig vom Schmuck bleiben.
// Vorsprünge an Wänden bleiben unter 0,3 m (Kapselradius), so streift die Figur nirgends sichtbar durch Mauerwerk.
import * as T from 'drei';
import { Bau, NEUTRAL, rechteck, vieleck } from './baukasten.js?v=v0.13';
import { toon, glut, fensterStoff, ferneStoff } from './stoffe.js?v=v0.13';
import { PALETTE } from './farben.js?v=v0.13';

const V = (x, y, z) => new T.Vector3(x, y, z);
const mal = (t, f) => t.map(v => v * f);

export class Bauwerke {
  constructor({ saat = 11, lichter }) {
    let s = saat; this.rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    this.bau = new Bau(); this.lichter = lichter; this.scheiben = []; this.rauch = [];
    this.M = { stein: toon('stein', { ton: true }), stein2: toon('stein2', { ton: true }), stein3: toon('stein3', { ton: true }), dach: toon('dach', { ton: true }), schiefer: toon('schiefer', { ton: true }),
      metall: toon('metall', { ton: true }), eisen: toon('eisen', { ton: true }), holz: toon('holz', { ton: true }), gruen: toon('gruen', { ton: true }), glut: glut(PALETTE.lampe[0], 1.45), warm: glut(PALETTE.lampe[1], 0.75) };
  }
  // Farbton je Haus: leicht heller/dunkler, leicht warm/kühl
  tonwert(streu = 0.05) { const h = (this.rnd() - 0.5) * streu, w = (this.rnd() - 0.5) * streu * 0.7; return [0.5 + h + w, 0.5 + h, 0.5 + h - w]; }

  // ---------- Fenster ----------
  // Mitte (x, y, z) auf der Wand, Normale (nx, nz), Breite w, Höhe h, art 'recht' | 'bogen'; Scheibe kommt in ein Instanz-Netz
  fenster(x, y, z, nx, nz, w, h, { art = 'recht', an = this.rnd() < 0.36, stoff = this.M.stein, ton = NEUTRAL, laden = null, einfach = false, balkon = false } = {}) {
    const dreh = Math.atan2(nx, nz), B = this.bau;
    this.scheiben.push([x + nx * 0.02, y, z + nz * 0.02, dreh, this.rnd(), an ? 1 : 0, w, h]);
    const m = new T.Matrix4().makeRotationY(dreh).setPosition(x, y, z);
    const q = (s, lx, ly, lz, hx, hy, hz, o = {}) => B.quader(s, new T.Matrix4().makeTranslation(lx, ly, lz).premultiply(m), hx, hy, hz, { fase: 0, ton, ohne: '-z', ...o });
    const hell = mal(ton, 1.1);
    q(stoff, 0, -h / 2 - 0.08, 0.1, w / 2 + 0.2, 0.08, 0.12, { ton: hell, fase: 0.03 });          // Sohlbank
    if (an && !einfach) q(this.M.warm, 0, -h / 2 + 0.012, 0.08, w / 2, 0.012, 0.09, { ohne: '-z-y' });    // Lichtschein auf der Bank
    if (einfach) return;
    const feinWar = B.fein; B.fein = true;
    q(stoff, -w / 2 - 0.07, 0, 0.06, 0.08, h / 2, 0.07); q(stoff, w / 2 + 0.07, 0, 0.06, 0.08, h / 2, 0.07);
    if (art === 'bogen') {
      // Zwickel über dem Rundbogen und Bogensteine
      const r = w / 2, yk = h / 2 - r, N = 5;
      for (const s of [-1, 1]) for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI / 2, b = (i + 1) / N * Math.PI / 2;
        const p = [[s * Math.cos(a) * r, yk + Math.sin(a) * r, 0.06], [s * r, h / 2, 0.06], [s * Math.cos(b) * r, yk + Math.sin(b) * r, 0.06]];
        B.flaeche(stoff, s > 0 ? p : [p[2], p[1], p[0]], ton, 0, m);
      }
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI, b = (i + 1) / 7 * Math.PI, R = r + (i === 3 ? 0.3 : 0.2), P = (c, rr) => [Math.cos(c) * rr, yk + Math.sin(c) * rr, 0.13];
        B.flaeche(stoff, [P(a, r), P(a, R), P(b, R), P(b, r)], hell, i === 3 ? 0.7 : i % 2 ? 0.15 : 0.35, m); }
    } else {
      q(stoff, 0, h / 2 + 0.1, 0.08, w / 2 + 0.17, 0.1, 0.1, { ton: hell, fase: 0.03 });              // Sturz
      if (this.rnd() < 0.4) q(stoff, 0, h / 2 + 0.24, 0.1, w / 2 + 0.24, 0.05, 0.13, { ton: hell });
    }
    if (laden) for (const s of [-1, 1]) q(laden, s * (w / 2 + 0.14 + w * 0.24), 0, 0.05, w * 0.24, h / 2, 0.04, { fase: 0.02 });
    if (balkon) {
      q(stoff, 0, -h / 2 - 0.2, 0.5, w / 2 + 0.45, 0.09, 0.55, { ohne: '', fase: 0.03, ton: hell });
      for (const s of [-1, 1]) q(stoff, s * (w / 2 + 0.2), -h / 2 - 0.46, 0.22, 0.09, 0.2, 0.22, { ohne: '' });
      const n = Math.ceil((w + 0.8) / 0.22);
      for (let i = 0; i <= n; i++) q(this.M.eisen, -w / 2 - 0.4 + (w + 0.8) * i / n, -h / 2 + 0.34, 1.0, 0.018, 0.45, 0.018, { ohne: '-y+y' });
      q(this.M.eisen, 0, -h / 2 + 0.8, 1.0, w / 2 + 0.43, 0.03, 0.035, { ohne: '' });
      for (const s of [-1, 1]) q(this.M.eisen, s * (w / 2 + 0.41), -h / 2 + 0.8, 0.5, 0.03, 0.03, 0.5, { ohne: '' });
    }
    B.fein = feinWar;
  }

  // ---------- Haus ----------
  // o: stein, ton, unten (y), fensterAb, bogen, reihe (m je Stockwerk), breite/hoehe der Fenster, dach, dachStoff, frei: Seiten ohne Schmuck
  haus(x, z, b, t, top, o = {}) {
    const B = this.bau, M = this.M, r = this.rnd;
    const stein = M[o.stein || ['stein', 'stein', 'stein2', 'stein3'][Math.floor(r() * 4)]], ton = o.ton || this.tonwert(0.07), hell = mal(ton, 1.1), dunkel = mal(ton, 0.86);
    const unten = o.unten ?? -30, art = o.bogen ?? r() < 0.45 ? 'bogen' : 'recht', reihe = o.reihe ?? 4.3, fw = o.fw ?? 1.15 + r() * 0.35, fh = o.fh ?? 1.95 + r() * 0.35;
    const kappe = Math.min(0.5, Math.min(b, t) * 0.06), abstand = o.abstand ?? 3.1 + r() * 0.8, frei = o.frei || [];
    B.anker = [x, z];
    B.turm(stein, x, z, rechteck(b, t, kappe), [[1, unten], [1, top - 0.5]], { ton, deckel: false });
    // Dachrand: Kragsteine, vorstehende Platte (12 cm), Deckfläche
    B.kiste(stein, x, z, b + 0.24, t + 0.24, top - 0.5, top, { ton: hell, fase: 0.09, ohne: '' });
    B.kiste(stein, x, z, b + 0.14, t + 0.14, top - 1.95, top - 1.65, { ton: hell, fase: 0.06, ohne: '' });
    const seiten = [[1, 0, t, b], [-1, 0, t, b], [0, 1, b, t], [0, -1, b, t]];
    const lisenen = o.lisenen ?? r() < 0.6, laden = art === 'recht' && r() < 0.4 ? [M.metall, M.dach, M.holz, M.schiefer][Math.floor(r() * 4)] : null;
    for (const [nx, nz, len, tief] of seiten) {
      const ohne = frei.some(f => f[0] === nx && f[1] === nz), dreh = Math.atan2(nx, nz);
      const P = (u, y, d) => [x + nx * (tief / 2 + d) + nz * u, y, z + nz * (tief / 2 + d) - nx * u];
      const teil = (s, u, y0, y1, br, d, k = {}) => { const [px, , pz] = P(u, 0, d / 2 - 0.02); B.kiste(s, px, pz, br, d + 0.04, y0, y1, { dreh, fase: 0.03, ton, ohne: '-z', ...k }); };
      B.fein = true;
      // Kragsteine unter der Dachplatte
      const nk = Math.max(2, Math.round((len - 0.8) / 1.25));
      for (let i = 0; i <= nk; i++) teil(stein, (i / nk - 0.5) * (len - 1.2), top - 1.12, top - 0.5, 0.34, 0.2, { ton: hell, ohne: '-z+y' });
      if (!ohne) {
        // Ecksteine (abwechselnd lang und kurz) und Lisenen
        if (!o.schlicht) for (let y = top - 2.6, i = 0; y > Math.max(unten, -4); y -= 1.0, i++) for (const s of [-1, 1]) teil(stein, s * (len / 2 - (i % 2 ? 0.62 : 0.46) - kappe * 0.9), y - 0.9, y, i % 2 ? 0.95 : 0.62, 0.055, { ton: i % 2 ? hell : ton, fase: 0.02 });
        B.fein = false;
        for (let y = top - reihe * 2 - 1.5; y > Math.max(unten, 0); y -= reihe * 3) teil(stein, 0, y - 0.15, y + 0.15, len - kappe * 2, 0.13, { ton: hell });
      }
      B.fein = false;
      const n = Math.max(1, Math.floor((len - 2.2) / abstand));
      const balkonSpalte = !ohne && r() < 0.3 ? Math.floor(r() * n) : -1;
      if (lisenen && !ohne && n > 1) for (let i = 1; i < n; i++) teil(stein, (i / n - 0.5) * (len - 2.0), Math.max(unten, -6), top - 1.95, 0.42, 0.12, { ton: dunkel });
      if (!ohne || o.fensterImLauf) for (let y = top - (o.fensterAb ?? 5), k = 0; y > Math.max(unten, -3); y -= reihe, k++) for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * (len - 2.0), [px, , pz] = P(u, 0, 0);
        const balkon = i === balkonSpalte && k > 1 && k % 2 === 0;
        this.fenster(px, y, pz, nx, nz, fw, fh, { art, stoff: stein, ton, laden, einfach: y < 4, balkon });
      }
      // Fallrohr an einer Kante
      if (!ohne && r() < 0.5) { B.fein = true; const u = (r() < 0.5 ? -1 : 1) * (len / 2 - 1.35), [px, , pz] = P(u, 0, 0.14); B.rohr(M.eisen, [V(px, top - 1.95, pz), V(px, Math.max(unten, -8), pz)], 0.085, { seiten: 6 }); for (let y = top - 4; y > 0; y -= 5) teil(M.eisen, u, y - 0.08, y + 0.08, 0.3, 0.2); B.fein = false; }
    }
    if (o.rand !== false) this.dachrand(x, z, b, t, top, stein, hell);
    if (o.dach) this.dach(x, z, b, t, top, o.dach, M[o.dachStoff || 'dach'], o);
    B.anker = null;
    return { stein, ton };
  }
  // niedriger Dachrand (12 cm, kein Hindernis): heller Deckstein ringsum, Eckpfosten
  dachrand(x, z, b, t, top, stein, ton) {
    const B = this.bau, h = 0.12, w = 0.42;
    B.kiste(stein, x, z + t / 2 - w / 2 + 0.06, b + 0.12, w, top, top + h, { ton, fase: 0.04 }); B.kiste(stein, x, z - t / 2 + w / 2 - 0.06, b + 0.12, w, top, top + h, { ton, fase: 0.04 });
    B.kiste(stein, x + b / 2 - w / 2 + 0.06, z, w, t - w * 1.7, top, top + h, { ton, fase: 0.04 }); B.kiste(stein, x - b / 2 + w / 2 - 0.06, z, w, t - w * 1.7, top, top + h, { ton, fase: 0.04 });
  }

  // ---------- Dächer ----------
  dach(x, z, b, t, y, art, stoff, { hoehe = null, ton = this.tonwert(0.08) } = {}) {
    const B = this.bau, M = this.M, k = Math.min(b, t), e = 0.35;
    const g = rechteck(b + e * 2, t + e * 2);
    if (art === 'spitz') {          // steiles Zeltdach mit Aufschiebling und Knauf
      const h = hoehe ?? k * 1.15;
      B.turm(stoff, x, z, g, [[1, y], [1, y + 0.18], [0.86, y + h * 0.13], [0.012, y + h]], { ton, deckel: false, grat: 0.2 });
      this.knauf(x, y + h, z, 0.22 + k * 0.012);
    } else if (art === 'haube') {   // geschweifte Haube mit Laterne
      const h = hoehe ?? k * 0.95;
      B.turm(stoff, x, z, g, [[1, y], [1, y + 0.18], [0.92, y + h * 0.16], [0.8, y + h * 0.34], [0.58, y + h * 0.5], [0.3, y + h * 0.6]], { ton, grat: 0.18, deckelStoff: M.stein });
      const lb = b * 0.3 + 0.1, lt = t * 0.3 + 0.1, ly = y + h * 0.6;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.kiste(M.stein, x + sx * lb * 0.42, z + sz * lt * 0.42, 0.24, 0.24, ly, ly + h * 0.2, { ton });
      B.kiste(M.glut, x, z, lb * 0.55, lt * 0.55, ly + 0.05, ly + h * 0.17, { fase: 0 });
      this.lichter.schein(V(x, ly + h * 0.1, z), 2.4 + k * 0.05, PALETTE.lampe[0], 0.5);
      B.turm(stoff, x, z, rechteck(lb + 0.5, lt + 0.5), [[1, ly + h * 0.2], [1, ly + h * 0.22], [0.012, ly + h * 0.52]], { ton, deckel: false, grat: 0.12 });
      this.knauf(x, ly + h * 0.52, z, 0.2);
    } else if (art === 'walm') {    // Walmdach mit First, dazu Gauben mit Licht
      const h = hoehe ?? k * 0.5, laengs = b > t;
      const fx = laengs ? (b - t * 0.9) / (b + 0.7) : 0.02, fz = laengs ? 0.02 : (t - b * 0.9) / (t + 0.7);
      B.turm(stoff, x, z, g, [[1, y], [1, y + 0.18], [Math.max(fx, 0.02), y + h, Math.max(fz, 0.02)]], { ton, deckel: false, grat: 0.2 });
      for (const [nx, nz, len, tief] of [[1, 0, t, b], [-1, 0, t, b], [0, 1, b, t], [0, -1, b, t]]) {
        if (len < 7) continue;
        const n = Math.max(1, Math.floor(len / 6));
        for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * len * 0.6, d = tief / 2 - h * 0.18; this.gaube(x + nx * d + nz * u, y + h * 0.2, z + nz * d - nx * u, nx, nz, stoff, ton); }
      }
    }
  }
  gaube(x, y, z, nx, nz, stoff, ton) {
    const B = this.bau, M = this.M, dreh = Math.atan2(nx, nz), m = new T.Matrix4().makeRotationY(dreh).setPosition(x, y, z);
    const F = (s, p, k = 0) => B.flaeche(s, p, ton, k, m);
    B.kiste(M.stein, x - nx * 0.9, z - nz * 0.9, 1.5, 2.2, y - 0.4, y + 1.35, { dreh, ton });
    this.fenster(x + nx * 0.2, y + 0.55, z + nz * 0.2, nx, nz, 0.85, 1.15, { stoff: M.stein, ton, an: this.rnd() < 0.6 });
    const w = 1.0, h = 0.75, v = 0.45, q = -2.3, u = 1.35;
    F(stoff, [[-w, u, v], [0, u + h, v], [0, u + h, q], [-w, u, q]]); F(stoff, [[0, u + h, v], [w, u, v], [w, u, q], [0, u + h, q]]); F(M.stein, [[-w, u, v], [w, u, v], [0, u + h, v]], 0.2);
  }
  knauf(x, y, z, r) {
    const B = this.bau, M = this.M.metall;
    B.rund(M, x, z, r * 0.5, r * 0.4, y - r, y + r * 0.6, { seiten: 6 });
    B.turm(M, x, z, vieleck(8, r), [[0.3, y + r * 0.4], [1, y + r * 1.2], [1, y + r * 1.7], [0.25, y + r * 2.6]], { grat: 0 });
    B.rund(M, x, z, r * 0.16, r * 0.05, y + r * 2.4, y + r * 9, { seiten: 5 });
  }

  // ---------- Dach-Zeug ----------
  kamin(x, z, y, { b = 1.1, t = 1.1, h = 2.2, stein = 'stein3', toepfe = 2, rauch = this.rnd() < 0.7 } = {}) {
    const B = this.bau, M = this.M, ton = this.tonwert(0.06);
    B.kiste(M[stein], x, z, b + 0.24, t + 0.24, y, y + 0.28, { ton }); B.kiste(M[stein], x, z, b, t, y + 0.28, y + h - 0.45, { ton });
    B.kiste(M[stein], x, z, b + 0.2, t + 0.2, y + h - 0.45, y + h - 0.25, { ton: mal(ton, 1.1), ohne: '' }); B.kiste(M[stein], x, z, b + 0.34, t + 0.34, y + h - 0.25, y + h, { ton: mal(ton, 1.14), ohne: '' });
    for (let i = 0; i < toepfe; i++) { const u = toepfe > 1 ? (i / (toepfe - 1) - 0.5) * (Math.max(b, t) - 0.55) : 0, px = x + (b >= t ? u : 0), pz = z + (b >= t ? 0 : u); B.rund(M.dach, px, pz, 0.19, 0.15, y + h, y + h + 0.5, { seiten: 8, ton }); }
    if (rauch) this.rauch.push(V(x, y + h + 0.5, z));
  }
  tank(x, z, y, { r = 1.3, h = 2.3, bein = 1.4 } = {}) {
    const B = this.bau, M = this.M, ton = this.tonwert(0.08);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.balken(M.eisen, V(x + sx * r * 0.85, y, z + sz * r * 0.85), V(x + sx * r * 0.62, y + bein, z + sz * r * 0.62), 0.14);
    for (const [a, c] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) B.balken(M.eisen, V(x + a[0] * r * 0.82, y + 0.25, z + a[1] * r * 0.82), V(x + c[0] * r * 0.66, y + bein - 0.1, z + c[1] * r * 0.66), 0.06);
    B.rund(M.eisen, x, z, r * 1.08, r * 1.08, y + bein, y + bein + 0.14, { seiten: 14 });
    B.rund(M.holz, x, z, r, r * 0.96, y + bein + 0.14, y + bein + h, { seiten: 14, ton });
    for (const f of [0.2, 0.52, 0.86]) B.rund(M.eisen, x, z, r * 1.025, r * 1.02, y + bein + h * f, y + bein + h * f + 0.09, { seiten: 14 });
    B.turm(M.schiefer, x, z, vieleck(14, r * 1.14), [[1, y + bein + h], [1, y + bein + h + 0.08], [0.04, y + bein + h + r * 0.75]], {});
    this.knauf(x, y + bein + h + r * 0.75, z, 0.1);
  }
  luefter(x, z, y, { b = 1.8, t = 1.4, h = 1.1, dreh = 0 } = {}) {
    const B = this.bau, M = this.M;
    B.kiste(M.eisen, x, z, b + 0.16, t + 0.16, y, y + 0.14, { dreh }); B.kiste(M.eisen, x, z, b, t, y + 0.14, y + h, { dreh, fase: 0.08, ton: [0.56, 0.56, 0.56] });
    const m = new T.Matrix4().makeRotationY(dreh).setPosition(x, y, z);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) B.quader(M.metall, new T.Matrix4().makeRotationX(s * 0.5).setPosition(0, 0.3 + i * (h - 0.5) / 5, s * (t / 2 + 0.02)).premultiply(m), b * 0.38, 0.02, 0.06, { fase: 0, ohne: '', ton: [0.4, 0.4, 0.42] });
    B.rund(M.metall, x, z, Math.min(b, t) * 0.34, Math.min(b, t) * 0.34, y + h, y + h + 0.16, { seiten: 12 });
    B.rund(M.eisen, x, z, Math.min(b, t) * 0.26, Math.min(b, t) * 0.26, y + h + 0.16, y + h + 0.2, { seiten: 12, ton: [0.3, 0.3, 0.32] });
  }
  // Oberlicht: Glasgiebel, unter dem es warm leuchtet
  oberlicht(x, z, y, b, t, { h = 0.95 } = {}) {
    const B = this.bau, M = this.M;
    B.kiste(M.stein2, x, z, b + 0.3, t + 0.3, y, y + 0.32, { ton: [0.52, 0.52, 0.52] });
    const X = b / 2, Z = t / 2, y0 = y + 0.32, y1 = y + 0.32 + h, n = Math.max(2, Math.round(b / 0.95));
    const F = p => B.flaeche(M.glut, p.map(([a, c, d]) => [x + a, c, z + d]), NEUTRAL, 0);
    F([[-X, y0, Z], [X, y0, Z], [X, y1, 0], [-X, y1, 0]]); F([[X, y0, -Z], [-X, y0, -Z], [-X, y1, 0], [X, y1, 0]]);
    F([[X, y0, Z], [X, y0, -Z], [X, y1, 0]]); F([[-X, y0, -Z], [-X, y0, Z], [-X, y1, 0]]);
    B.balken(M.eisen, V(x - X - 0.05, y1 + 0.02, z), V(x + X + 0.05, y1 + 0.02, z), 0.13, 0.1);
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) B.balken(M.eisen, V(x - X + b * i / n, y0, z + s * Z), V(x - X + b * i / n, y1 + 0.02, z), i % n ? 0.05 : 0.09, 0.07);
    for (const s of [-1, 1]) B.balken(M.eisen, V(x - X, (y0 + y1) / 2, z + s * Z / 2), V(x + X, (y0 + y1) / 2, z + s * Z / 2), 0.045, 0.06);
    this.lichter.laterne(V(x, y1 + 0.5, z), 6.5, 2.1);
  }
  // Laterne auf einem Pfosten (h) oder an der Wand (nx, nz)
  laterne(x, y, z, { h = 2.6, nx = 0, nz = 0, r = 8.5 } = {}) {
    const B = this.bau, M = this.M; let lx = x, lz = z, ly = y;
    if (nx || nz) {
      lx = x + nx * 0.75; lz = z + nz * 0.75; ly = y - 0.4;
      B.balken(M.eisen, V(x, y + 0.25, z), V(lx, y + 0.25, lz), 0.07); B.balken(M.eisen, V(x, y - 0.25, z), V(x + nx * 0.45, y + 0.22, z + nz * 0.45), 0.05); B.balken(M.eisen, V(lx, y + 0.25, lz), V(lx, ly + 0.3, lz), 0.03);
    } else {
      B.rund(M.eisen, x, z, 0.2, 0.12, y, y + 0.35, { seiten: 8 }); B.rund(M.eisen, x, z, 0.065, 0.05, y + 0.3, y + h - 0.2, { seiten: 6 }); ly = y + h;
    }
    B.turm(M.glut, lx, lz, vieleck(6, 0.17), [[0.75, ly - 0.24], [1, ly + 0.14]], { deckel: false });
    B.rund(M.metall, lx, lz, 0.16, 0.16, ly - 0.3, ly - 0.24, { seiten: 6 });
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2; B.balken(M.eisen, V(lx + Math.cos(a) * 0.14, ly - 0.24, lz + Math.sin(a) * 0.14), V(lx + Math.cos(a) * 0.19, ly + 0.14, lz + Math.sin(a) * 0.19), 0.025); }
    B.turm(M.metall, lx, lz, vieleck(6, 0.29), [[1, ly + 0.14], [0.9, ly + 0.2], [0.12, ly + 0.42]], {});
    this.lichter.laterne(V(lx, ly, lz), r, 1.6);
  }
  // Leine von p nach q (Durchhang d) mit Glühbirnen im Abstand a
  lichterkette(p, q, d = 1.6, a = 1.5) {
    const n = 20, pt = u => V(p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u - 4 * d * u * (1 - u), p.z + (q.z - p.z) * u);
    this.bau.rohr(this.M.eisen, Array.from({ length: n + 1 }, (_, i) => pt(i / n)), 0.025, { seiten: 4, ton: [0.3, 0.3, 0.35] });
    const l = p.distanceTo(q), k = Math.floor(l / a);
    for (let i = 1; i < k; i++) { const b = pt(i / k); b.y -= 0.16; this.lichter.birne(b); }
  }
  kabel(p, q, d = 1.2, r = 0.03) { const n = 12; this.bau.rohr(this.M.eisen, Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return V(p.x + (q.x - p.x) * u, p.y + (q.y - p.y) * u - 4 * d * u * (1 - u), p.z + (q.z - p.z) * u); }), r, { seiten: 4, ton: [0.3, 0.3, 0.35] }); }
  // Kübel mit Strauch
  kuebel(x, z, y, { b = 1.6, t = 0.7, dreh = 0 } = {}) {
    const B = this.bau, M = this.M, r = this.rnd;
    B.kiste(M.stein3, x, z, b, t, y, y + 0.55, { dreh, ton: this.tonwert() });
    const c = Math.cos(dreh), s = Math.sin(dreh), n = Math.max(2, Math.round(b / 0.45));
    for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * b * 0.85, w = (r() - 0.5) * t * 0.4, g = 0.3 + r() * 0.25, px = x + u * c + w * s, pz = z - u * s + w * c, py = y + 0.5, f = 0.4 + r() * 0.2;
      B.turm(M.gruen, px, pz, vieleck(6, g, r()), [[0.55, py], [1, py + g * 0.6], [0.85, py + g * 1.2], [0.2, py + g * 1.8]], { ton: [f, f, f] }); }
  }
  antenne(x, z, y, h = 7) {
    const B = this.bau, M = this.M.eisen;
    B.rund(M, x, z, 0.1, 0.04, y, y + h, { seiten: 5 });
    for (let i = 0; i < 4; i++) { const w = 0.9 - i * 0.16, yy = y + h * (0.55 + i * 0.1); B.balken(M, V(x - w, yy, z), V(x + w, yy, z), 0.04); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28; B.balken(M, V(x, y + h * 0.6, z), V(x + Math.cos(a) * h * 0.22, y, z + Math.sin(a) * h * 0.22), 0.018); }
  }
  // Fahne an der Wand: Stoffbahn in drei Falten
  fahne(x, y, z, nx, nz, { w = 1.7, h = 5.5, stoff = 'dach' } = {}) {
    const B = this.bau, M = this.M, dreh = Math.atan2(nx, nz), m = new T.Matrix4().makeRotationY(dreh).setPosition(x, y, z);
    B.quader(M.metall, new T.Matrix4().makeTranslation(0, 0.05, 0.22).premultiply(m), w / 2 + 0.2, 0.05, 0.05, { ohne: '' });
    const n = 6; for (let i = 0; i < n; i++) { const a = -w / 2 + w * i / n, b = a + w / n, za = i % 2 ? 0.24 : 0.12, zb = i % 2 ? 0.12 : 0.24, spitz = u => -h + (Math.abs(u) / (w / 2)) * 0.9 - 0;
      B.flaeche(toon(stoff, { ton: true, muster: null, beidseitig: true }), [[a, spitz(a) - 0.0, za], [b, spitz(b), zb], [b, 0, zb], [a, 0, za]], i % 2 ? [0.44, 0.44, 0.44] : [0.54, 0.54, 0.54], 0, m); }
    // Zeichen: Raute im Kreis
    const R = w * 0.27, my = -h * 0.36; B.flaeche(M.stein, [[0, my - R, 0.27], [R * 0.7, my, 0.27], [0, my + R, 0.27], [-R * 0.7, my, 0.27]], [0.62, 0.6, 0.56], 0.5, m);
  }
  // Steinbrücke zwischen zwei Häusern (Kulisse, tief unten) mit Bögen und Laternen
  bruecke(p, q, y, w = 3) {
    const B = this.bau, M = this.M, d = V(q.x - p.x, 0, q.z - p.z), l = d.length(), dreh = Math.atan2(-d.z, d.x), mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, ton = this.tonwert();
    const n = Math.max(1, Math.round(l / 9)), s = l / n;
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const m = new T.Matrix4().makeRotationY(dreh).setPosition(p.x + d.x * u, y - s * 0.62, p.z + d.z * u); B.bogen(M.stein, m, s, s * 0.62, w, s * 0.78, s * 0.12, { ton }); }
    B.kiste(M.stein, mx, mz, l, w + 0.4, y, y + 0.3, { dreh, ton, ohne: '' });
    for (const sgn of [-1, 1]) B.kiste(M.stein, mx + Math.sin(dreh) * (w / 2) * sgn, mz + Math.cos(dreh) * (w / 2) * sgn, l, 0.3, y + 0.3, y + 1.0, { dreh, ton: mal(ton, 1.1) });
    for (let i = 0; i <= n; i++) if (i % 2 === 0) { const u = i / n; this.laterne(p.x + d.x * u + Math.sin(dreh) * (w / 2 - 0.1), y + 1.0, p.z + d.z * u + Math.cos(dreh) * (w / 2 - 0.1), { h: 1.7, r: 10 }); }
  }

  // ---------- Fertigstellen ----------
  fertig(gruppe) {
    const im = new T.InstancedMesh(new T.PlaneGeometry(1, 1), fensterStoff(), this.scheiben.length), o = new T.Object3D(), fd = new Float32Array(this.scheiben.length * 4);
    this.scheiben.forEach(([x, y, z, dreh, zf, an, w, h], i) => { o.position.set(x, y, z); o.rotation.set(0, dreh, 0); o.scale.set(w, h, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); fd.set([zf, an, w, h], i * 4); });
    im.geometry.setAttribute('fd', new T.InstancedBufferAttribute(fd, 4));
    im.frustumCulled = false; im.castShadow = false; gruppe.add(im);
    const M = this.M;
    return this.bau.backen(gruppe, { schatten: s => s !== M.glut && s !== M.warm });
  }

  // ---------- Ferne Stadt: zwei Ringe mit verschiedenen Umrissen, Fenster als Farbfeld ----------
  ferne(gruppe, { innen = 135, mitte = 330, aussen = 1050, frei = () => true } = {}) {
    const B = new Bau({ feld: 5000 }), r = this.rnd, F = [ferneStoff('stein'), ferneStoff('stein2')], D = [toon('schiefer', { ton: true, muster: null, lampen: false }), toon('dach', { ton: true, muster: null, lampen: false }), toon('metall', { ton: true, muster: null, lampen: false })];
    const lichtSpitzen = [];
    const turm = (x, z, b, h, fein) => {
      const t = b * (0.75 + r() * 0.5), s = 0.5 + (r() - 0.5) * 0.12, ton = [s, s, s + 0.01], mat = F[Math.floor(r() * 2)], dm = D[Math.floor(r() * 3)], id = r(), dreh = r() * 1.57;
      const stufen = 1 + Math.floor(r() * 3); let y = -40, w = 1, rest = h + 40;
      for (let i = 0; i < stufen; i++) {
        const hh = i === stufen - 1 ? rest : rest * (0.5 + r() * 0.2), g = rechteck(b * w, t * w, b * w * 0.08);
        // Kennzahl des Hauses steckt im a-Kanal (Fenster-Zufall)
        const ziel = B._ziel(mat, 0, 0), ab = ziel.ton.length;
        B.anker = [0, 0]; B.turm(mat, x, z, g, [[1, y], [0.985, y + hh]], { ton, dreh });
        for (let k = ab + 3; k < ziel.ton.length; k += 4) ziel.ton.a[k] = id * 255;
        if (fein) B.turm(D[0], x, z, rechteck(b * w + 0.9, t * w + 0.9, b * w * 0.08), [[1, y + hh - 0.6], [1, y + hh + 0.5]], { ton, dreh });
        y += hh; rest -= hh; w *= 0.66 + r() * 0.16;
      }
      const db = b * w * 1.12, dt = t * w * 1.12, art = r();
      // Kronen: gestufter Abschluss mit schlankem Helm, Kuppel, flaches Dach mit Aufbau, selten ein Walmdach
      if (art < 0.4) { const dh = db * (0.8 + r() * 0.9), k = 0.42 + r() * 0.16; B.turm(mat, x, z, rechteck(db * 0.66, dt * 0.66), [[1, y], [1, y + dh * 0.3]], { ton, dreh }); B.turm(dm, x, z, rechteck(db * k * 1.3, dt * k * 1.3), [[1, y + dh * 0.3], [0.86, y + dh * 0.4], [0.42, y + dh * 0.72], [0.3, y + dh * 0.9], [0.02, y + dh * 1.7]], { ton, dreh, deckel: false }); if (r() < 0.5) lichtSpitzen.push(V(x, y + dh * 1.7 + 0.5, z)); }
      else if (art < 0.62) { const dh = db * 0.6; B.turm(dm, x, z, vieleck(8, db * 0.42), [[1, y], [0.94, y + dh * 0.4], [0.7, y + dh * 0.75], [0.3, y + dh], [0.05, y + dh * 1.25], [0.01, y + dh * 2.2]], { ton, deckel: false }); }
      else if (art < 0.76) { const dh = db * (0.45 + r() * 0.3); B.turm(dm, x, z, rechteck(db * 1.12, dt * 1.12), [[1, y], [0.55, y + dh * 0.7], [0.5, y + dh * 0.78], [0.1, y + dh * 1.15]], { ton, dreh }); }
      else { B.turm(D[0], x, z, rechteck(db * 0.5, dt * 0.5), [[1, y], [1, y + b * 0.25]], { ton, dreh }); B.turm(D[0], x, z, rechteck(0.5, 0.5), [[1, y + b * 0.25], [0.2, y + b * (0.7 + r() * 0.6)]], { ton, dreh }); }
      B.anker = null;
    };
    for (let i = 0; i < 74; i++) { const a = i / 74 * Math.PI * 2 + r() * 0.12, d = innen + Math.pow(r(), 1.3) * (mitte - innen), x = Math.cos(a) * d, z = Math.sin(a) * d; if (!frei(x, z)) continue; turm(x, z, 11 + r() * 14, 14 + r() * (48 + d * 0.16), true); }
    for (let i = 0; i < 230; i++) { const a = r() * Math.PI * 2, d = mitte + Math.pow(r(), 0.8) * (aussen - mitte); turm(Math.cos(a) * d, Math.sin(a) * d, 18 + r() * 34, 10 + r() * (60 + d * 0.13), false); }
    // drei Riesen als Landmarken am Horizont
    for (const [a, d, b, h] of [[2.5, 620, 62, 250], [4.05, 760, 74, 310], [5.55, 540, 46, 215]]) turm(Math.cos(a) * d, Math.sin(a) * d, b, h, false);
    for (const p of lichtSpitzen) this.lichter.schein(p, 1.6, PALETTE.fensterAn[1], 0.7);
    const netze = B.backen(gruppe, { schatten: () => false });
    for (const n of netze) { n.frustumCulled = false; n.receiveShadow = false; }
    return netze;
  }
}
