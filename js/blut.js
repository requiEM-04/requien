// Blut: Tropfen und Fäden in der Luft, Lachen und Spritzer am Boden, Strahlen aus offenen Wunden, stetes Tröpfeln in der Welt.
// Zäh, dunkel und nass, nie leuchtend. Ein Zeichenaufruf für alles, was fliegt, einer für alles, was liegt; feste Felder, im Spiel wird
// nichts neu angelegt. Wie viel fließt, bestimmt die Einstellung „Blut“ (ruhe.js, blutF).
import * as T from 'drei';
import { PALETTE } from './farben.js?v=r0.7';
import { WELT, dunst, himmelGrund } from './stoffe.js?v=r0.7';
import { rauschKarte } from './rauschbild.js?v=r0.7';
import { Feld, flaeche, grundstoff } from './effekte.js?v=r0.7';
import { RUHE } from './ruhe.js?v=r0.7';

const { Fn, abs, atan, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, color, cos, cross, dot, float, length, max, mix, normalize, positionGeometry, pow, reflect, select, sin, smoothstep, sqrt, texture, varying, vec2, vec3, vec4 } = T.TSL;
const C = h => color(h), zuf = (a, b) => a + Math.random() * (b - a), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const FALL = 15, TROPFEN = 420, FLECKEN = 220, TROCKNET = 26;   // m/s², Zahl der Plätze, s bis eine Lache stumpf ist
const nebel = (() => { const c = new T.Color(PALETTE.blut[1]); return [c.r, c.g, c.b]; })();
const _a = new T.Vector3(), _n = new T.Vector3(), _s = new T.Vector3(), _h = new T.Vector3();

// Fliegendes Blut: langer Faden mit Kopf und Perlen, der mit dem Alter reißt
function tropfenStoff() {
  const m = grundstoff(), a = attribute('ba', 'vec4'), b = attribute('bb', 'vec4'), c = attribute('bc', 'vec4');
  // ba = Lage + halbe Breite, bb = Richtung + halbe Länge, bc = (Alter 0 … 1, Zufall, Deckkraft, Art: 0 Tropfen … 1 Faden, 2 Gischt)
  const q = positionGeometry.xy, zu = cameraPosition.sub(a.xyz), weg = length(zu), quer = normalize(cross(b.xyz, zu).add(vec3(0.0001, 0, 0)));
  const p = a.xyz.add(b.xyz.mul(q.y.mul(max(b.w, weg.mul(0.0016))))).add(quer.mul(q.x.mul(max(a.w, weg.mul(0.0012)))));
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p, 1)));
  const vq = varying(q), vc = varying(c), vp = varying(p), dick = a.w.min(0.1), ab = varying(dick.mul(26).add(1)), ganz = varying(dick.mul(80).add(3)), form = varying(max(b.w, weg.mul(0.0016)).div(max(a.w, weg.mul(0.0012))));
  m.colorNode = Fn(() => {
    const y = vq.y, z = vec2(vc.y.mul(7.3), vc.y.mul(3.1)), n = texture(rauschKarte(), vec2(y.mul(form).mul(0.011).add(z.x), z.y)).rgb, alt = vc.x, lose = vc.w.greaterThan(1.5);
    // Faden: dünn und ungleich, Perlen darin, reißt mit der Zeit in Stücke; vorn ein schwerer Kopf
    const rund = sqrt(max(float(1).sub(y.mul(y)), 0)), kopf = smoothstep(0.55, 0.8, y).mul(sqrt(max(float(1).sub(smoothstep(0.8, 1, y)), 0))), riss = smoothstep(alt.mul(1.1).add(0.18), alt.mul(1.1).add(0.34), n.r.add(n.b.mul(0.35)));
    const breit = mix(rund, max(kopf, smoothstep(-1, -0.3, y).mul(smoothstep(1, 0.9, y)).mul(pow(n.g, 2.2).mul(1.1).add(0.07)).mul(riss)), vc.w.min(1)).clamp(0, 1), x = vq.x.div(max(breit, 0.02)), aF = smoothstep(1.1, 0.75, abs(x)).mul(smoothstep(0.03, 0.09, breit));
    // Gischt: ein ganzer Schwarm feiner Tropfen in einer Fläche, der sich lichtet
    const k = texture(rauschKarte(), vq.mul(vec2(1.05, 0.62)).add(z)).g, r = length(vq), schwelle = alt.mul(0.16).add(0.67).add(r.mul(r).mul(0.26)), aG = smoothstep(schwelle, schwelle.add(0.03), k), hoch = k.sub(schwelle).mul(5).clamp(0, 1);
    const wb = select(lose, hoch, float(1).sub(x.mul(x)).clamp(0, 1)), glanz = select(lose, smoothstep(0.25, 0.6, hoch).mul(0.25), smoothstep(0.3, 0.06, abs(x.add(0.34))).mul(0.4));
    return vec4(dunst(mix(C(PALETTE.blut[2]), C(PALETTE.blut[0]), select(lose, float(0.2), wb.mul(0.34).add(0.05))).add(C(PALETTE.sonnlicht).mul(glanz.mul(0.22))), vp), select(lose, aG, aF).mul(vc.z).mul(smoothstep(ab, ganz, length(cameraPosition.sub(vp)))));   // dicht vor der Linse blendet es aus, sonst deckt ein einziger Faden das halbe Bild
  })();
  return m;
}
// Liegendes Blut: Spritzer mit Fingern und Nebentropfen (Art 0), Lache (Art 1), Lauf an einer Wand (Art 2). Frisch spiegelt es den Himmel,
// später ist es stumpf und fast schwarz
function fleckenStoff() {
  const m = grundstoff(), a = attribute('fa', 'vec4'), b = attribute('fb', 'vec4'), c = attribute('fc', 'vec4'), d = attribute('fd', 'vec4');
  // fa = Lage + Größe, fb = Normale + Winkel, fc = (Trockenheit, Art, Zufall, Deckkraft), fd = (Streckung, …)
  const q = positionGeometry.xy, n = b.xyz, liegt = n.y.greaterThan(0.7);
  const t = select(liegt, vec3(cos(b.w), 0, sin(b.w)), normalize(vec3(n.z, 0, n.x.negate()).add(vec3(0.0001, 0, 0)))), s = cross(t, n);
  const p = a.xyz.add(t.mul(q.x.mul(a.w))).add(s.mul(q.y.mul(a.w).mul(d.x)));
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p, 1)));
  m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -3;
  const vq = varying(q), vc = varying(c), vp = varying(p), vn = varying(n);
  m.colorNode = Fn(() => {
    const r = length(vq), w = atan(vq.y, vq.x).div(6.2832), z = vc.z.mul(9.7), V = normalize(cameraPosition.sub(vp));
    const grob = texture(rauschKarte(), vec2(w.add(z), z.mul(0.37))).r, fein = texture(rauschKarte(), vec2(w.mul(4).add(z), z.mul(0.71))).g, korn = texture(rauschKarte(), vq.mul(0.21).add(z)).rgb;
    const rand = mix(grob.mul(0.42).add(0.24).add(pow(fein, 3).mul(0.62)), grob.mul(0.5).add(0.52), smoothstep(0.5, 1, vc.y).mul(smoothstep(1.6, 1.4, vc.y)));
    const spritz = float(1).sub(smoothstep(-0.025, 0.0, r.sub(rand))), neben = smoothstep(0.66, 0.72, korn.g).mul(smoothstep(1, 0.72, r)).mul(smoothstep(0.7, 0.4, vc.y));
    // Lauf: oben breit, unten einzelne Bahnen, die verschieden weit kommen
    const x = vq.x, bahn = texture(rauschKarte(), vec2(x.mul(0.33).add(z), 0.13)).rg, tief = vq.y.mul(-0.5).add(0.5), lauf = smoothstep(0.02, -0.03, tief.sub(bahn.r.mul(1.7).sub(0.18).add(bahn.g.mul(0.25)))).mul(smoothstep(1, 0.8, abs(x).add(tief.mul(0.25))));
    const deck = mix(max(spritz, neben), lauf, smoothstep(1.4, 1.6, vc.y)), dick = mix(smoothstep(0, 0.4, rand.sub(r)), lauf.mul(0.6), smoothstep(1.4, 1.6, vc.y));
    const nass = float(1).sub(vc.x), f = mix(C(PALETTE.blut[1]), C(PALETTE.blut[2]).mul(mix(1.5, 1, nass)), dick.mul(0.7).add(vc.x.mul(0.35)).clamp(0, 1)).mul(korn.r.mul(0.35).add(0.82)).toVar();
    const N = normalize(vn.add(korn.sub(0.5).mul(0.12))), R = reflect(V.negate(), N), F = pow(float(1).sub(max(dot(N, V), 0)), 3).mul(0.55).add(0.05);
    f.addAssign(himmelGrund(vec3(R.x, max(R.y, 0.05), R.z)).mul(F).mul(nass).mul(dick.mul(0.8).add(0.2)));
    f.addAssign(C(PALETTE.sonnlicht).mul(pow(max(dot(R, WELT.sonne), 0), 60).mul(nass).mul(0.5)));
    return vec4(dunst(f, vp), clamp(deck, 0, 1).mul(vc.w).mul(mix(1, 0.86, vc.x)));
  })();
  return m;
}

export class Blut {
  // stege: Plattformen { x, z, y, r }, auf denen Blut liegen bleibt; fx: Effekte für den feinen Nebel
  constructor(szene, { stege = [], fx }) {
    this.fx = fx; this.stege = stege; this.strahlen = []; this.stellen = []; this.ti = 0; this.fi = 0; this.jeBild = 0; this.zeit = 0;
    this.flug = new Feld(szene, TROPFEN, ['ba', 'bb', 'bc'], flaeche(), tropfenStoff(), 3); this.T = Array.from({ length: TROPFEN }, () => ({ an: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, l: 0, t: 0, d: 1, s: 0, fleck: 0, faden: 1 }));
    this.grund = new Feld(szene, FLECKEN, ['fa', 'fb', 'fc', 'fd'], flaeche(), fleckenStoff(), 1); this.L = Array.from({ length: FLECKEN }, () => ({ an: false, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, w: 0, r: 1, art: 0, s: 0, a: 1, t: 0, zeit: 0.2, dauer: 1e9, streck: 1, folgt: null }));
  }
  // Altes Blut der Welt: Liste aus [x, y, z, Größe, { art, n, streck, w }], einmal gelegt, steht immer da
  welt(szene, liste) {
    if (!liste?.length) return; const f = this.fest = new Feld(szene, liste.length, ['fa', 'fb', 'fc', 'fd'], flaeche(), this.grund.netz.material, 1), { fa, fb, fc, fd } = f.a;
    liste.forEach(([x, y, z, r, { art = 0, n = null, w = Math.random() * 6.283, streck = 1, trocken = zuf(0.25, 0.8) } = {}], i) => { fa.setXYZW(i, x, y + 0.03 + (i % 16) * 0.0015, z, r); fb.setXYZW(i, n ? n.x : 0, n ? n.y : 1, n ? n.z : 0, w); fc.setXYZW(i, trocken, art, Math.random(), 0.94); fd.setXYZW(i, streck, 0, 0, 0); }); f.fertig(liste.length);
  }
  leeren() { for (const t of this.T) t.an = false; for (const t of this.L) t.an = false; this.strahlen.length = 0; this.bild(0); }
  boden(x, y, z) { let h = 0; for (const s of this.stege) if (y > s.y - 1.2 && s.y > h && (x - s.x) ** 2 + (z - s.z) ** 2 < s.r * s.r) h = s.y; return h; }

  // ---------- Bausteine ----------
  // r halbe Breite, l halbe Länge, d Lebensdauer, fleck = Größe des Spritzers, wenn er aufschlägt
  tropfen(x, y, z, vx, vy, vz, r, l, d = 2.4, { fleck = 0, faden = 1 } = {}) { const t = this.T[this.ti++ % TROPFEN]; Object.assign(t, { an: true, x, y, z, vx, vy, vz, r, l, t: 0, d, s: Math.random(), fleck, faden }); }
  // Fleck mit Normale n (ohne: flach am Boden); zeit = s, bis er seine Größe hat; dauer = s, bis er wieder verschwindet
  fleck(x, y, z, r, { art = 0, n = null, w = Math.random() * 6.283, zeit = 0.16, streck = 1, a = 1, dauer = 1e9, trocken = 0 } = {}) {
    const t = this.L[this.fi++ % FLECKEN]; Object.assign(t, { an: true, x, y: y + 0.035 + (this.fi % 24) * 0.0016, z, nx: n ? n.x : 0, ny: n ? n.y : 1, nz: n ? n.z : 0, w, r, art, s: Math.random(), a, t: trocken * TROCKNET, zeit, streck, dauer, folgt: null }); return t;
  }
  nebel(p, n, st, m) { for (let i = 0, z = Math.round((6 + 8 * st) * Math.max(0.4, RUHE.blutF)); i < z; i++) this.fx.ballen(p.x + zuf(-0.4, 0.4) * m, p.y + zuf(-0.4, 0.4) * m, p.z + zuf(-0.4, 0.4) * m, n.x * zuf(1, 8) + zuf(-3, 3), zuf(-1, 4), n.z * zuf(1, 8) + zuf(-3, 3), zuf(0.3, 0.75) * Math.max(0.6, m), zuf(0.45, 1.1), { a: 0.62, f: nebel, wachs: 2.6, g: 2.4, zieh: 3.4 }); }
  // Ein Schnitt reißt auf: Fächer aus langen Fäden quer zur Klinge, schwere Tropfen, Nebel. n = weg vom Körper, m = Größe des Requiems
  schwall(p, n, st = 0.6, m = 1) {
    const f = RUHE.blutF, g = Math.max(0.45, Math.min(1.7, m)), w = Math.sqrt(g), quer = _s.set(-n.z, 0, n.x), neig = zuf(-0.5, 0.5);
    const los = (u, v, b, h, r, l, d, o) => this.tropfen(p.x + quer.x * u * g, p.y + u * neig * g, p.z + quer.z * u * g, n.x * v + quer.x * b, h + u * neig * 7, n.z * v + quer.z * b, r, l, d, o);
    for (let i = 0, z = Math.round((12 + 12 * st) * f); i < z; i++) { const u = zuf(-1, 1), r = zuf(0.4, 0.95) * w; los(u, zuf(3, 13) * (0.6 + 0.6 * st) * w, u * zuf(3, 9) * w, zuf(0, 7), r, r * zuf(1, 2.1), zuf(0.5, 1.1), { faden: 2 }); }
    for (let i = 0, z = Math.round((16 + 20 * st) * f); i < z; i++) { const u = zuf(-1, 1), r = zuf(0.03, 0.075) * w; los(u, zuf(5, 17) * (0.6 + 0.6 * st) * w, u * zuf(5, 13) * w, zuf(1, 9), r, r * zuf(14, 34), zuf(0.9, 1.8), { fleck: i % 3 ? 0 : zuf(0.4, 1.2) * g }); }
    for (let i = 0, z = Math.round((26 + 34 * st) * f); i < z; i++) { const u = zuf(-1, 1), r = zuf(0.022, 0.07) * w; los(u, zuf(1, 12) * w, zuf(-7, 7), zuf(-1, 9), r, r * zuf(1.2, 3.5), 3.2, { fleck: i % 3 ? 0 : zuf(0.5, 1.7) * g, faden: 0.2 }); }
    this.nebel(p, n, st, g);
  }
  // Offene Wunde: wo(v) füllt v mit dem Ort, hin(v) mit der Richtung. Schießt im Takt des Herzens und wird schwächer
  strahl({ wo, hin, m = 1, kraft = 1, dauer = 3, takt = 1.35, warte = 0 }) { if (this.strahlen.length > 7) this.strahlen.shift(); const s = { wo, hin, m, kraft, dauer, takt, t: -warte, rest: 0 }; this.strahlen.push(s); return s; }
  // Guss gerade nach unten, dick wie aus einem Eimer: menge = Tropfen je s, d = wie lange einer fällt (kurz, wenn ihn unterwegs etwas auffängt)
  guss(p, dt, breit, menge, vy = -6, d = 3) {
    for (let k = Math.floor(menge * RUHE.blutF * dt + Math.random()); k > 0; k--) { const a = Math.random(), r = (a < 0.12 ? zuf(0.2, 0.36) : zuf(0.03, 0.08)) * breit, q = Math.random() * dt, w = Math.random() * 6.283, u = Math.sqrt(Math.random()) * 0.42 * breit, z = zuf(0.3, 0.9); this.tropfen(p.x + Math.cos(w) * u, p.y + vy * q, p.z + Math.sin(w) * u, Math.cos(w) * z, vy * zuf(0.75, 1.15), Math.sin(w) * z, r, r * (a < 0.12 ? zuf(1.5, 2.6) : a < 0.6 ? zuf(8, 16) : zuf(3, 6)), d, { fleck: d > 2 && Math.random() < 0.2 ? zuf(0.7, 1.7) * breit : 0, faden: a < 0.12 ? 2 : a < 0.6 ? 1 : 0.2 }); }
  }
  // Lache, die langsam größer wird
  lache(x, z, r, { y = null, zeit = 6, a = 0.96 } = {}) { return this.fleck(x, y ?? this.boden(x, 200, z), z, r, { art: 1, zeit, a }); }
  // Stete Tropfstelle in der Welt: p hängt über dem Boden, takt in s
  stelle(p, takt = 1.4, r = 0.05) { this.stellen.push({ p, takt, r, t: Math.random() * takt }); }
  // Steht man in frischem Blut?
  nass(x, y, z) { return this.L.some(t => t.an && t.ny > 0.7 && t.t < TROCKNET * 0.8 && t.r > 0.6 && Math.abs(t.y - y) < 0.4 && (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r * 0.55) ** 2); }

  // ---------- je Bild ----------
  bild(dt, fuss = null) {
    this.zeit += dt; this.jeBild = 0; const f = RUHE.blutF;
    for (let i = this.strahlen.length - 1; i >= 0; i--) {
      const s = this.strahlen[i]; s.t += dt; if (s.t < 0) continue; if (s.t > s.dauer) { this.strahlen.splice(i, 1); continue; }
      const puls = 0.22 + 0.78 * Math.max(0, Math.sin(s.t * s.takt * 6.283 + 0.9)) ** 2, k = s.kraft * Math.pow(1 - s.t / s.dauer, 0.6) * puls, g = klemm(s.m, 0.45, 1.7);
      s.rest += dt * 88 * f * Math.min(1.4, k + 0.12); if (s.rest < 1) continue; s.wo(_a); s.hin(_n); const v0 = (4 + 13 * k) * Math.sqrt(g);
      while (s.rest >= 1) { s.rest--; const v = v0 * zuf(0.72, 1.08), b = v0 * 0.13, r = zuf(0.025, 0.075) * Math.sqrt(g) * (0.6 + 0.5 * k), q = Math.random() * dt, art = Math.random(), gi = art < 0.22; this.tropfen(_a.x + _n.x * v * q, _a.y + _n.y * v * q, _a.z + _n.z * v * q, _n.x * v + zuf(-b, b), _n.y * v + zuf(-b, b), _n.z * v + zuf(-b, b), gi ? r * 7 : r, gi ? r * 13 : r * (art < 0.6 ? zuf(9, 22) : zuf(1.3, 4)), gi ? 0.9 : 3, { fleck: !gi && Math.random() < 0.3 ? zuf(0.4, 1.1) * g : 0, faden: gi ? 2 : art < 0.6 ? 1 : 0.2 }); }
    }
    if (fuss && dt > 0) for (const s of this.stellen) { if ((s.t -= dt) > 0) continue; s.t = s.takt * zuf(0.7, 1.5); if ((s.p.x - fuss.x) ** 2 + (s.p.z - fuss.z) ** 2 > 4900) continue; this.tropfen(s.p.x + zuf(-0.1, 0.1), s.p.y, s.p.z + zuf(-0.1, 0.1), 0, -0.2, 0, s.r, s.r * zuf(2, 5), 4, { faden: 0.7 }); }
    let n = 0; { const { ba, bb, bc } = this.flug.a, A = ba.array, B = bb.array, D = bc.array;
      for (const t of this.T) {
        if (!t.an) continue; t.t += dt; const u = t.t / t.d; if (u >= 1) { t.an = false; continue; }
        const br = Math.exp(-0.35 * dt); t.vx *= br; t.vz *= br; t.vy -= FALL * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt;
        if (t.vy < 0 && dt > 0) { const h = this.boden(t.x, t.y - t.vy * dt, t.z); if (t.y <= h + 0.02) { t.an = false; if (t.fleck && this.jeBild++ < 5) { const l = Math.hypot(t.vx, t.vz); this.fleck(t.x, h, t.z, t.fleck, { w: Math.atan2(-t.vx, t.vz), streck: 1 + Math.min(1.1, l / Math.max(4, -t.vy) * 0.8), a: 0.95 }); } continue; } }
        const o = n * 4, l = Math.hypot(t.vx, t.vy, t.vz) || 1;
        A[o] = t.x; A[o + 1] = t.y; A[o + 2] = t.z; A[o + 3] = t.r * (t.faden > 1.5 ? 0.6 + u * 1.1 : 1 - 0.35 * u); B[o] = t.vx / l; B[o + 1] = t.vy / l; B[o + 2] = t.vz / l; B[o + 3] = t.l * (t.faden > 1.5 ? 1 + u * 0.6 : Math.min(1.5, 0.35 + l * 0.07));
        D[o] = u; D[o + 1] = t.s; D[o + 2] = Math.min(1, (1 - u) * 5); D[o + 3] = t.faden; n++;
      } this.flug.fertig(n); }
    n = 0; { const { fa, fb, fc, fd } = this.grund.a;
      for (const t of this.L) {
        if (!t.an) continue; t.t += dt; if (t.t > t.dauer) { t.an = false; continue; } if (t.folgt) t.folgt(t);
        const w = klemm(t.t / t.zeit), r = t.r * (0.25 + 0.75 * (1 - (1 - w) ** 3)); fa.setXYZW(n, t.x, t.y, t.z, r); fb.setXYZW(n, t.nx, t.ny, t.nz, t.w); fc.setXYZW(n, klemm((t.t - t.zeit) / TROCKNET) ** 0.7, t.art, t.s, t.a * klemm((t.dauer - t.t) / 2)); fd.setXYZW(n, t.streck, 0, 0, 0); n++;
      } this.grund.fertig(n); }
  }
}
