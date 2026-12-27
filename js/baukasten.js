// Baukasten : sammelt Formen in Weltkoordinaten und backt sie je Stoff und Feld zu wenigen großen Netzen.
// So darf jeder Bau viele kleine Teile haben (Gesimse, Fensterrahmen, Kragsteine, Rohre), ohne dass jedes Teil einen
// eigenen Zeichenaufruf kostet. Jede Form bringt das Attribut „ton“ mit: rgb = Farbton (0,5 = unverändert), a = Fase
// (fängt Licht, siehe stoffe.js). Kanten sind gefast, nie nackte Klötze (Stil-Blatt 8).
import * as T from 'drei';

export const NEUTRAL = [0.5, 0.5, 0.5];
const _a = new T.Vector3(), _b = new T.Vector3(), _n = new T.Vector3(), _v = new T.Vector3();

// Wachsender Puffer: gleich im Zielformat statt als Zahlenliste, die im Speicher das Vielfache kostet (iPhone)
class Puffer {
  constructor(Art) { this.Art = Art; this.a = new Art(4096); this.length = 0; }
  platz(n) { if (this.length + n > this.a.length) { const b = new this.Art(Math.max(this.a.length * 2, this.length + n)); b.set(this.a); this.a = b; } }
  fertig() { return this.a.slice(0, this.length); }
}
// Punkte (x, y, z …) auf 16 Bit bringen: Ecke des Netzes und ein gemeinsames Maß für alle Achsen (so bleiben Normalen richtig)
function packen(p) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], a = p.a, n = p.length / 3;
  for (let i = 0; i < n * 3; i++) { const k = i % 3; if (a[i] < lo[k]) lo[k] = a[i]; if (a[i] > hi[k]) hi[k] = a[i]; }
  const mass = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 1e-3), feld = new Uint16Array(n * 4), f = 65535 / mass;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) feld[i * 4 + k] = Math.round((a[i * 3 + k] - lo[k]) * f);
  return { feld, ecke: lo, mass };
}
const byte = x => Math.max(0, Math.min(255, x * 255));

export class Bau {
  // fein = true: was jetzt dazukommt, ist kleiner Schmuck in eigenen, kleineren Netzen, die aus der Ferne ausgeblendet werden
  constructor({ feld = 72 } = {}) { this.feld = feld; this.sammlung = new Map(); this.zahl = 0; this.fein = false; }

  // stoff.weit: wenige Dreiecke über die ganze Welt verteilt, dann lieber ein einziges Netz als viele Zeichenaufrufe
  _ziel(stoff, x, z) {
    const f = stoff.weit ? 1e6 : this.fein ? this.feld * 0.6 : this.feld, k = (this.fein ? 'f' : '') + stoff.id + '|' + Math.floor(x / f) + '|' + Math.floor(z / f);
    let s = this.sammlung.get(k);
    if (!s) this.sammlung.set(k, s = { stoff, fein: this.fein, pos: new Puffer(Float32Array), nor: new Puffer(Int8Array), ton: new Puffer(Uint8Array), idx: new Puffer(Uint32Array) });
    return s;
  }
  // ebenes Vieleck (gegen den Uhrzeigersinn von außen gesehen), p = Liste von [x, y, z]
  flaeche(stoff, p, ton = NEUTRAL, kante = 0, m = null) {
    const q = m ? p.map(a => { _v.set(a[0], a[1], a[2]).applyMatrix4(m); return [_v.x, _v.y, _v.z]; }) : p;
    const o = q[0];
    // Normale aus dem ganzen Vieleck (Newell), damit auch zusammenfallende Ecken gehen
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
    const l = Math.hypot(nx, ny, nz); if (l < 1e-7) return;
    nx /= l; ny /= l; nz /= l;
    const s = this._ziel(stoff, this.anker ? this.anker[0] : o[0], this.anker ? this.anker[1] : o[2]);
    // jede Ecke nur einmal, dazu eine Dreiecksliste: ein Viereck kostet vier Ecken statt sechs
    const n = q.length, P = s.pos, N = s.nor, C = s.ton, I = s.idx, ab = P.length / 3, r = byte(ton[0]), g = byte(ton[1]), bl = byte(ton[2]), kk = byte(kante);
    P.platz(n * 3); N.platz(n * 4); C.platz(n * 4); I.platz((n - 2) * 3);
    const pa = P.a, na = N.a, ca = C.a, ia = I.a;
    for (const e of q) {
      pa[P.length++] = e[0]; pa[P.length++] = e[1]; pa[P.length++] = e[2];
      na[N.length++] = nx * 127; na[N.length++] = ny * 127; na[N.length++] = nz * 127; na[N.length++] = 0;
      ca[C.length++] = r; ca[C.length++] = g; ca[C.length++] = bl; ca[C.length++] = kk;
    }
    for (let i = 1; i < n - 1; i++) { ia[I.length++] = ab; ia[I.length++] = ab + i; ia[I.length++] = ab + i + 1; this.zahl++; }
  }
  // Quader um die Mitte (0,0,0) der Matrix m, halbe Maße hx/hy/hz, Fase r; ohne = Liste weggelassener Seiten ('+y', '-y', …)
  quader(stoff, m, hx, hy, hz, { fase = 0.05, ton = NEUTRAL, ohne = '-y' } = {}) {
    const r = Math.min(fase, hx * 0.45, hy * 0.45, hz * 0.45);
    const weg = s => ohne.includes(s);
    const F = (p, kante = 0) => this.flaeche(stoff, p, ton, kante, m);
    const X = hx, Y = hy, Z = hz, x = hx - r, y = hy - r, z = hz - r;
    // unten ohne Fase, wenn die Unterseite fehlt (steht auf)
    const yu = weg('-y') ? -Y : -y;
    if (!weg('+x')) F([[X, yu, z], [X, yu, -z], [X, y, -z], [X, y, z]]);
    if (!weg('-x')) F([[-X, yu, -z], [-X, yu, z], [-X, y, z], [-X, y, -z]]);
    if (!weg('+z')) F([[-x, yu, Z], [x, yu, Z], [x, y, Z], [-x, y, Z]]);
    if (!weg('-z')) F([[x, yu, -Z], [-x, yu, -Z], [-x, y, -Z], [x, y, -Z]]);
    if (!weg('+y')) F([[-x, Y, z], [x, Y, z], [x, Y, -z], [-x, Y, -z]]);
    if (!weg('-y')) F([[-x, -Y, -z], [x, -Y, -z], [x, -Y, z], [-x, -Y, z]]);
    if (r < 0.004) return;
    // senkrechte Fasen
    F([[x, yu, Z], [X, yu, z], [X, y, z], [x, y, Z]], 1); F([[X, yu, -z], [x, yu, -Z], [x, y, -Z], [X, y, -z]], 1);
    F([[-x, yu, -Z], [-X, yu, -z], [-X, y, -z], [-x, y, -Z]], 1); F([[-X, yu, z], [-x, yu, Z], [-x, y, Z], [-X, y, z]], 1);
    // obere Fasen und Ecken
    if (!weg('+y')) {
      F([[-x, y, Z], [x, y, Z], [x, Y, z], [-x, Y, z]], 1); F([[x, y, -Z], [-x, y, -Z], [-x, Y, -z], [x, Y, -z]], 1);
      F([[X, y, z], [X, y, -z], [x, Y, -z], [x, Y, z]], 1); F([[-X, y, -z], [-X, y, z], [-x, Y, z], [-x, Y, -z]], 1);
      F([[x, y, Z], [X, y, z], [x, Y, z]], 1); F([[X, y, -z], [x, y, -Z], [x, Y, -z]], 1); F([[-x, y, -Z], [-X, y, -z], [-x, Y, -z]], 1); F([[-X, y, z], [-x, y, Z], [-x, Y, z]], 1);
    }
    if (!weg('-y')) {
      F([[x, -y, Z], [-x, -y, Z], [-x, -Y, z], [x, -Y, z]], 0.5); F([[-x, -y, -Z], [x, -y, -Z], [x, -Y, -z], [-x, -Y, -z]], 0.5);
      F([[X, -y, -z], [X, -y, z], [x, -Y, z], [x, -Y, -z]], 0.5); F([[-X, -y, z], [-X, -y, -z], [-x, -Y, -z], [-x, -Y, z]], 0.5);
    }
  }
  // stehende Kiste: Mitte x/z, Breite b (x), Tiefe t (z), von y0 bis y1, dreh um die Hochachse
  kiste(stoff, x, z, b, t, y0, y1, { dreh = 0, ...o } = {}) {
    const m = new T.Matrix4().makeRotationY(dreh).setPosition(x, (y0 + y1) / 2, z);
    this.quader(stoff, m, b / 2, (y1 - y0) / 2, t / 2, o);
  }
  // Balken von p nach q (Vector3), Querschnitt b × h
  balken(stoff, p, q, b, h = b, o = {}) {
    const d = _a.subVectors(q, p), l = d.length(); if (l < 1e-4) return;
    const mitte = _b.addVectors(p, q).multiplyScalar(0.5);
    const m = new T.Matrix4().lookAt(q, p, Math.abs(d.y / l) > 0.98 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)).setPosition(mitte.x, mitte.y, mitte.z);
    this.quader(stoff, m, b / 2, h / 2, l / 2, { fase: 0.02, ohne: '', ...o });
  }
  // Ringe übereinander: grund = Vieleck [[x, z], …] um die Mitte (gegen den Uhrzeigersinn von oben), stufen = [[Faktor, y], …]
  // kanten = Anteil der Ecken, die als helle Grate gelten
  turm(stoff, x, z, grund, stufen, { ton = NEUTRAL, deckel = true, dreh = 0, deckelStoff = null, grat = 0 } = {}) {
    const c = Math.cos(dreh), s = Math.sin(dreh), n = grund.length;
    const P = (i, k) => { const [gx, gz] = grund[(i + n) % n], [f, y, fz] = stufen[k], a = gx * f, b = gz * (fz ?? f); return [x + a * c + b * s, y, z - a * s + b * c]; };
    for (let k = 0; k < stufen.length - 1; k++) for (let i = 0; i < n; i++) this.flaeche(stoff, [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], ton);
    if (deckel) this.flaeche(deckelStoff || stoff, grund.map((_, i) => P(i, stufen.length - 1)), ton);
    if (grat) for (let k = 0; k < stufen.length - 1; k++) for (let i = 0; i < n; i++) {
      const a = P(i, k), b = P(i, k + 1);
      this.balken(stoff, new T.Vector3(...a), new T.Vector3(...b), grat, grat, { fase: grat * 0.3, ton: ton.map(v => v * 1.12) });
    }
  }
  rund(stoff, x, z, r0, r1, y0, y1, { seiten = 12, ...o } = {}) {
    this.turm(stoff, x, z, vieleck(seiten, r0), [[1, y0], [r1 / r0, y1]], o);
  }
  // Rohr oder Seil entlang von Punkten (Vector3)
  rohr(stoff, punkte, r, { seiten = 6, ton = NEUTRAL } = {}) {
    const ringe = punkte.map((p, i) => {
      const d = new T.Vector3().subVectors(punkte[Math.min(punkte.length - 1, i + 1)], punkte[Math.max(0, i - 1)]).normalize();
      const q = new T.Vector3().crossVectors(d, Math.abs(d.y) > 0.95 ? _a.set(1, 0, 0) : _a.set(0, 1, 0)).normalize(), h = new T.Vector3().crossVectors(q, d);
      return Array.from({ length: seiten }, (_, k) => { const w = k / seiten * Math.PI * 2, c = Math.cos(w) * r, s = Math.sin(w) * r; return [p.x + q.x * c + h.x * s, p.y + q.y * c + h.y * s, p.z + q.z * c + h.z * s]; });
    });
    for (let i = 0; i < ringe.length - 1; i++) for (let k = 0; k < seiten; k++) { const k2 = (k + 1) % seiten; this.flaeche(stoff, [ringe[i][k], ringe[i + 1][k], ringe[i + 1][k2], ringe[i][k2]], ton); }
  }
  // Wand mit Rundbogen-Öffnung. m: lokale x = entlang der Wand, y = oben, z = Dicke. Öffnung w breit, Kämpfer bei yk
  bogen(stoff, m, breite, hoehe, dicke, w, yk, { ton = NEUTRAL, teile = 10 } = {}) {
    const B = breite / 2, W = w / 2, D = dicke / 2, F = (p, k = 0) => this.flaeche(stoff, p, ton, k, m);
    const arc = Array.from({ length: teile + 1 }, (_, i) => { const a = Math.PI * (1 - i / teile); return [Math.cos(a) * W, yk + Math.sin(a) * W]; });
    for (const s of [1, -1]) {
      const z = D * s, Q = p => F(s > 0 ? p : [...p].reverse());
      Q([[-B, 0, z], [-W, 0, z], [-W, yk, z], [-B, yk, z]]); Q([[W, 0, z], [B, 0, z], [B, yk, z], [W, yk, z]]);
      Q([[-B, yk, z], [-W, yk, z], [-W, hoehe, z], [-B, hoehe, z]]); Q([[W, yk, z], [B, yk, z], [B, hoehe, z], [W, hoehe, z]]);
      for (let i = 0; i < teile; i++) Q([[arc[i][0], arc[i][1], z], [arc[i + 1][0], arc[i + 1][1], z], [arc[i + 1][0], hoehe, z], [arc[i][0], hoehe, z]]);
      // Bogensteine als heller Rand
      for (let i = 0; i < teile; i++) { const f = 1 + 0.32 / W, a = arc[i], b = arc[i + 1], g = q => [q[0] * f, yk + (q[1] - yk) * f, z + 0.06 * s];
        const h = q => [q[0], q[1], z + 0.06 * s]; F(s > 0 ? [h(a), h(b), g(b), g(a)] : [g(a), g(b), h(b), h(a)], i % 2 ? 0.35 : 0.6); }
    }
    F([[-W, 0, D], [-W, 0, -D], [-W, yk, -D], [-W, yk, D]]); F([[W, 0, -D], [W, 0, D], [W, yk, D], [W, yk, -D]]);
    for (let i = 0; i < teile; i++) F([[arc[i][0], arc[i][1], D], [arc[i][0], arc[i][1], -D], [arc[i + 1][0], arc[i + 1][1], -D], [arc[i + 1][0], arc[i + 1][1], D]]);
    F([[-B, 0, -D], [-B, 0, D], [-B, hoehe, D], [-B, hoehe, -D]]); F([[B, 0, D], [B, 0, -D], [B, hoehe, -D], [B, hoehe, D]]);
    F([[-B, hoehe, D], [B, hoehe, D], [B, hoehe, -D], [-B, hoehe, -D]]);
  }

  // Netze anlegen. je Feld und Stoff eins; schatten = wirft Schatten in die Weltkarte (Schicht 1)
  backen(gruppe, { schatten = () => true } = {}) {
    const netze = [];
    for (const [schluessel, s] of this.sammlung) {
      const g = new T.BufferGeometry();
      // Lage in 16 Bit je Achse, gemessen an der Ecke des Netzes (Stufen unter 3 mm): zusammen ein Drittel weniger Speicher (iPhone)
      const { feld, ecke, mass } = packen(s.pos);
      g.setAttribute('position', new T.BufferAttribute(feld, 4, true));
      g.setIndex(new T.BufferAttribute(s.pos.length / 3 > 65535 ? s.idx.fertig() : Uint16Array.from(s.idx.a.subarray(0, s.idx.length)), 1));
      g.setAttribute('normal', new T.BufferAttribute(s.nor.fertig(), 4, true));
      g.setAttribute('ton', new T.BufferAttribute(s.ton.fertig(), 4, true));
      this.sammlung.delete(schluessel);   // Arbeitspuffer gleich freigeben
      g.computeBoundingSphere();
      const m = new T.Mesh(g, s.stoff);
      m.castShadow = schatten(s.stoff); m.receiveShadow = true; m.matrixAutoUpdate = false;
      m.position.set(...ecke); m.scale.setScalar(mass); m.updateMatrix();
      m.userData.kugel = g.boundingSphere.clone().applyMatrix4(m.matrix);   // Lage in der Welt, für Feinheiten
      m.layers.enable(1);
      m.userData.fein = s.fein;
      gruppe.add(m); netze.push(m);
    }
    return netze;
  }
}

// Kleinen Schmuck weit weg ausblenden (weit = Abstand in m zwischen Kamera und Rand des Netzes)
export class Feinheiten {
  constructor(netze) { this.netze = netze.filter(n => n.userData.fein); this.takt = 0; }
  bild(kamera, weit) {
    if (this.takt++ % 8) return;
    for (const n of this.netze) { const k = n.userData.kugel; n.visible = k.center.distanceTo(kamera.position) - k.radius < weit; }
  }
}

export function vieleck(n, r, versatz = 0) { return Array.from({ length: n }, (_, i) => { const a = -(i + 0.5 + versatz) / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }); }
// Rechteck mit gekappten Ecken (c = Maß der Kappung), gegen den Uhrzeigersinn von oben
export function rechteck(b, t, c = 0) {
  const B = b / 2, H = t / 2;
  if (c <= 0) return [[-B, H], [B, H], [B, -H], [-B, -H]];
  return [[-B + c, H], [B - c, H], [B, H - c], [B, -H + c], [B - c, -H], [-B + c, -H], [-B, -H + c], [-B, H - c]];
}
