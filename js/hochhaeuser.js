// Hochhaus-Gelände (v0.5, neu gebaut v0.10): 48 riesige Türme in einem Raster mit breiten Straßen, zum Üben mit dem Wurfhaken.
// An jeder Fassade sitzen Anker in Stockwerk-Abständen, so dass man sich von Haus zu Haus schwingen und auch hochhangeln kann
// (Anker höher greifen, Seil zieht ein, oben loslassen). In der Mitte ein freier Platz mit Stufen-Blöcken, Lauf-Wänden unten an
// den Häusern und Schienen von den Dächern des inneren Rings hinunter, darüber sechs schräge Türme an Seilen.
// Maße aus den Tempo-Werten: Straßen 30–40 m (Hakenreichweite 34 m), Anker alle etwa 22 m hoch.
// Die Fenster sind kein Netz, sondern stecken im Stoff (toon mit fassade): so kosten alle Türme zusammen nur ein paar hundert
// Dreiecke. Gesimse, Kronen und Dach-Zeug kommen aus dem Baukasten.
import * as T from 'drei';
import { festerQuader, festerBoden, festeSaeule } from './physik.js?v=v0.12';
import { PALETTE } from './farben.js?v=v0.12';
import { Laufwand, Schiene, kurve, schieneBauen, wandMarkieren, ankerFeld } from './strecke.js?v=v0.12';
import { MOND, WELT, toon, glut } from './stoffe.js?v=v0.12';
import { rechteck, vieleck } from './baukasten.js?v=v0.12';
import { Bauwerke } from './bauwerke.js?v=v0.12';
import { Lichter } from './lichter.js?v=v0.12';
import { himmelBauen } from './himmel.js?v=v0.12';
import { rauchBauen, himmelsLaternen } from './dampf.js?v=v0.12';

export const START = new T.Vector3(0, 0, 10);
export const START_BLICK = 0;   // Blick nach -z
export const NAME = 'Hochhäuser', UNTER = 'Schwing dich nach oben';
export const STAUB = PALETTE.wolke[0];
const RASTER = 64, GURT = 25.9;   // GURT = sieben Stockwerke, dort sitzt in der Fassade ein Band ohne Fenster

const V = (x, y, z) => new T.Vector3(x, y, z);

// Wände mit Fenstern: Vierecke mit dem Attribut „wand“ (siehe fassade() in stoffe.js), je Stein ein Netz
class Fassaden {
  constructor() { this.je = new Map(); }
  // p = vier Ecken (unten links, unten rechts, oben rechts, oben links, von außen gesehen), halb = halbe Wandbreite (0 = ohne Fenster)
  wand(stein, p, halb, y0, y1, id, ton) {
    if (!this.je.has(stein)) this.je.set(stein, { pos: [], nor: [], wand: [], ton: [] });
    const s = this.je.get(stein), n = V().subVectors(p[1], p[0]).cross(V().subVectors(p[3], p[0])).normalize(), w = [[-halb, y0], [halb, y0], [halb, y1], [-halb, y1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { s.pos.push(p[i].x, p[i].y, p[i].z); s.nor.push(n.x, n.y, n.z); s.wand.push(w[i][0], w[i][1], halb, id); s.ton.push(ton[0], ton[1], ton[2], 0); }
  }
  // stehender Turm mit gefasten Kanten
  turm(stein, x, z, b, t, y0, y1, id, ton, kappe = 0.6) {
    const g = rechteck(b, t, kappe), n = g.length;
    for (let i = 0; i < n; i++) {
      const a = g[i], c = g[(i + 1) % n], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      this.wand(stein, [V(x + a[0], y0, z + a[1]), V(x + c[0], y0, z + c[1]), V(x + c[0], y1, z + c[1]), V(x + a[0], y1, z + a[1])], l > 2 ? l / 2 : 0, y0, y1, id, ton);
    }
  }
  bauen(gruppe) {
    for (const [stein, s] of this.je) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(s.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(s.nor, 3));
      g.setAttribute('wand', new T.Float32BufferAttribute(s.wand, 4)); g.setAttribute('ton', new T.Float32BufferAttribute(s.ton, 4));
      const m = new T.Mesh(g, toon(stein, { ton: true, muster: null, fassade: true }));
      m.castShadow = true; m.receiveShadow = true; m.layers.enable(1); gruppe.add(m);
    }
  }
}

export function gelaendeBauen(szene, welt, { grafik } = {}) {
  const gruppe = new T.Group(); szene.add(gruppe);
  const anker = [], laufwaende = [], schienen = [], sammel = [];
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lichter = new Lichter(), H = new Bauwerke({ saat: 23, lichter }), B = H.bau, M = H.M, fassaden = new Fassaden();
  // feste Form: Quader mit Mitte x/z, Breite b, Tiefe t, von y0 bis y1
  const fest = (x, z, b, t, y0, y1) => festerQuader(welt, V(x, (y0 + y1) / 2, z), { x: b / 2, y: (y1 - y0) / 2, z: t / 2 });

  // ---------- Boden: Straßen mit Gehwegen, Spuren und Zebrastreifen ----------
  festerBoden(welt, 0);
  const boden = new T.Mesh(new T.PlaneGeometry(3000, 3000), toon('schiefer', { muster: 'mauer' }));
  boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; gruppe.add(boden);
  const linien = toon('stein', { ton: true, muster: null, lage: 1 }), gehweg = toon('stein', { ton: true, muster: 'mauer', lage: 1 });
  for (const [s, k] of [[gehweg, -1], [linien, -2]]) { s.polygonOffset = true; s.polygonOffsetFactor = k; s.polygonOffsetUnits = k * 2; }
  const platte = (stoff, x, z, b, t, y, ton) => B.flaeche(stoff, [[x - b / 2, y, z + t / 2], [x + b / 2, y, z + t / 2], [x + b / 2, y, z - t / 2], [x - b / 2, y, z - t / 2]], ton);
  // Platz: helles Pflaster als achteckige Fläche, ringsum ein Randstein
  for (const [stoff, g, y, ton] of [[linien, 30.4, 0.012, [0.38, 0.39, 0.42]], [gehweg, 30, 0.02, [0.5, 0.5, 0.51]]]) B.flaeche(stoff, rechteck(g * 2, g * 2, 17).map(([a, c]) => [a, y, c]), ton);
  const RAND = 3.5 * RASTER, STRICH = [0.42, 0.43, 0.46];
  for (let k = -3; k <= 2; k++) {
    const m = (k + 0.5) * RASTER;
    for (let a = -RAND + 5; a < RAND; a += 7) {
      const q = ((a / RASTER) % 1 + 1) % 1; if (Math.abs(q - 0.5) < 0.17) continue;   // Kreuzungen frei lassen
      platte(linien, m, a, 0.22, 3, 0.03, STRICH); platte(linien, a, m, 3, 0.22, 0.03, STRICH);
    }
    for (let j = -3; j <= 2; j++) {
      const n = (j + 0.5) * RASTER;
      if (Math.max(Math.abs(m), Math.abs(n)) > 100) continue;
      for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) { platte(linien, m + i * 1.3, n + s * 11.5, 0.65, 3.4, 0.03, STRICH); platte(linien, m + s * 11.5, n + i * 1.3, 3.4, 0.65, 0.03, STRICH); }
    }
  }

  // ---------- Türme im Raster (Mitte frei als Platz) ----------
  const STEINE = ['stein', 'stein2', 'stein3', 'stein', 'stein2', 'stein'];
  const haeuser = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    if (i === 0 && j === 0) continue;
    const ring = Math.max(Math.abs(i), Math.abs(j));
    const b = 24 + Math.round(rnd() * 8), t = 24 + Math.round(rnd() * 8);
    const top = ring === 1 ? 54 + Math.round(rnd() * 30) : ring === 2 ? 100 + Math.round(rnd() * 70) : 150 + Math.round(rnd() * 110);
    haeuser.push({ x: i * RASTER, z: j * RASTER, b, t, top, ring, stein: STEINE[(i * 7 + j * 3 + 42) % 6], id: haeuser.length * 10 });
  }
  for (const h of haeuser) turmBauen(h);

  function turmBauen({ x, z, b, t, top, ring, stein, id }) {
    const s = M[stein], ton = H.tonwert(0.08), hell = ton.map(v => v * 1.12), dunkel = ton.map(v => v * 0.8);
    fest(x, z, b, t, 0, top);
    B.anker = [x, z];
    fassaden.turm(stein, x, z, b, t, 0, top, id, ton);
    B.flaeche(s, rechteck(b, t, 0.6).map(([a, c]) => [x + a, top, z + c]), ton);
    // Sockel, Gurte an den Bändern, Dachrand; alles steht höchstens 0,25 m vor, damit nichts beim Klettern stört
    B.kiste(s, x, z, b + 0.3, t + 0.3, 0, 0.8, { ton: dunkel, fase: 0.1 });
    for (let y = GURT; y < top - 6; y += GURT) { B.kiste(s, x, z, b + 0.36, t + 0.36, y - 0.3, y + 0.25, { ton: hell, fase: 0.1, ohne: '' }); B.kiste(s, x, z, b + 0.22, t + 0.22, y + 3.5, y + 3.85, { ton: hell, fase: 0.08, ohne: '' }); }
    B.kiste(s, x, z, b + 0.24, t + 0.24, top - 2.1, top - 1.75, { ton: hell, fase: 0.08, ohne: '' });
    B.kiste(s, x, z, b + 0.42, t + 0.42, top - 0.7, top - 0.001, { ton: hell, fase: 0.14, ohne: '+y' });
    H.dachrand(x, z, b, t, top, s, hell);
    // Eckpfeiler und zwei Lisenen je Seite ziehen den Blick nach oben
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.kiste(s, x + sx * (b / 2 - 0.62), z + sz * (t / 2 - 0.62), 1.5, 1.5, 0.8, top - 0.7, { ton: dunkel, fase: 0.3, ohne: '-y+y' });
    platte(gehweg, x, z, b + 7, t + 7, 0.015, [0.46, 0.46, 0.48]);
    for (const q of [-1, 1]) { platte(linien, x, z + q * (t / 2 + 3.5), b + 7.3, 0.3, 0.03, [0.36, 0.37, 0.4]); platte(linien, x + q * (b / 2 + 3.5), z, 0.3, t + 7, 0.03, [0.36, 0.37, 0.4]); }
    if (ring === 1) dachZeug(x, z, b, t, top); else krone(x, z, b, t, top, stein, id, ton, ring);
    B.anker = null;
  }
  // Dächer des inneren Rings: Zeug an der Außenkante, Mitte (Gold) und innere Ecke (Schienen) bleiben frei
  function dachZeug(x, z, b, t, y) {
    const ax = Math.sign(x) || 1, az = Math.sign(z) || 1, px = x + ax * (b / 2 - 4), pz = z + az * (t / 2 - 4);
    H.tank(px, pz, y); festeSaeule(welt, V(px, y + 2.2, pz), 2.2, 1.35);
    H.oberlicht(x - ax * (b / 2 - 4.5), pz, y, 5, 3); fest(x - ax * (b / 2 - 4.5), pz, 5.2, 3.2, y, y + 1.1);
    H.luefter(px, z - az * (t / 2 - 5) * 0.2, y); fest(px, z - az * (t / 2 - 5) * 0.2, 2, 1.6, y, y + 1.2);
    H.antenne(px - ax * 3.4, pz + az * 1.6, y, 9);
  }
  // Kronen der hohen Türme: ein bis zwei Absätze (fest, ringsum bleibt Platz zum Laufen), darauf Helm, Haube oder Mast
  function krone(x, z, b, t, y, stein, id, ton, ring) {
    const s = M[stein], hell = ton.map(v => v * 1.12), stufen = ring === 2 ? 1 : 2; let kb = b * 0.56, kt = t * 0.56, yy = y;
    for (let i = 0; i < stufen; i++) {
      const h = (ring === 2 ? 7.4 : 14.8) + Math.round(H.rnd() * 2) * 3.7;
      fassaden.turm(stein, x, z, kb, kt, yy, yy + h, id + i + 1, ton, 0.5); fest(x, z, kb, kt, yy, yy + h);
      B.flaeche(s, rechteck(kb, kt, 0.5).map(([a, c]) => [x + a, yy + h, z + c]), ton);
      B.kiste(s, x, z, kb + 0.5, kt + 0.5, yy + h - 0.8, yy + h + 0.1, { ton: hell, fase: 0.16, ohne: '' });
      yy += h; kb *= 0.6; kt *= 0.6;
    }
    const r = Math.min(kb, kt), art = Math.floor(H.rnd() * 3), dach = [M.dach, M.metall, M.schiefer][Math.floor(H.rnd() * 3)];
    if (art === 0) B.turm(dach, x, z, rechteck(kb * 1.1, kt * 1.1, 0.4), [[1, yy + 0.1], [0.82, yy + r * 0.35], [0.36, yy + r * 1.1], [0.2, yy + r * 1.6], [0.03, yy + r * 3]], { grat: 0.18 });
    else if (art === 1) B.turm(dach, x, z, vieleck(12, r * 0.56), [[1, yy + 0.1], [0.96, yy + r * 0.22], [0.78, yy + r * 0.48], [0.45, yy + r * 0.68], [0.12, yy + r * 0.8], [0.03, yy + r * 1.7]], {});
    else { B.rund(M.eisen, x, z, r * 0.2, r * 0.1, yy, yy + r * 0.8, { seiten: 8 }); B.rund(M.eisen, x, z, r * 0.07, 0.06, yy + r * 0.8, yy + r * 2.6, { seiten: 6 }); }
    const spitze = V(x, yy + r * [3, 1.7, 2.6][art], z);
    lichter.schein(spitze, 1.8, PALETTE.fensterAn[1], 0.8);
  }

  // ---------- Anker an den Fassaden: Ausleger 1,6 m vor der Wand, je Seite zwei Reihen versetzt, alle 22 m höher ----------
  const arme = [];
  for (const h of haeuser) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const len = nx ? h.t : h.b, halb = nx ? h.b / 2 : h.t / 2;
    for (let y = 14, k = 0; y < h.top - 4; y += 22, k++) for (const s of [-1, 1]) {
      const u = s * len * 0.3, yy = y + (s > 0 && k % 2 ? 11 : 0);
      if (yy > h.top - 4) continue;
      const w = V(h.x + nx * halb + (nz ? u : 0), yy, h.z + nz * halb + (nx ? u : 0)), p = V(w.x + nx * 1.6, yy, w.z + nz * 1.6);
      anker.push(p); arme.push([w, p]);
    }
  }
  // Ausleger: Balken mit Strebe, alle in einem Aufruf
  {
    const g = new T.BufferGeometry(), teile = [new T.BoxGeometry(0.16, 0.2, 1.1).translate(0, 0.72, -0.25), new T.BoxGeometry(0.12, 0.12, 1.5).rotateX(-0.72).translate(0, 0.2, -0.22), new T.BoxGeometry(0.4, 1.5, 0.12).translate(0, 0.25, -0.75), new T.BoxGeometry(0.1, 0.2, 0.1).translate(0, 0.66, 0.26)].map(q => q.toNonIndexed());
    for (const n of ['position', 'normal']) g.setAttribute(n, new T.Float32BufferAttribute(teile.flatMap(q => [...q.attributes[n].array]), 3));
    const im = new T.InstancedMesh(g, toon('eisen', { muster: null, lampen: false }), arme.length), o = new T.Object3D();
    arme.forEach(([w, p], i) => { o.position.lerpVectors(w, p, 0.5); o.lookAt(p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.receiveShadow = true; im.frustumCulled = false; gruppe.add(im);
  }

  // ---------- Platz in der Mitte ----------
  const klotz = (x, z, b, t, y1, stein) => { fest(x, z, b, t, 0, y1); const ton = H.tonwert(0.06); B.kiste(M[stein], x, z, b, t, 0, y1 - 0.4, { ton, fase: 0.12, ohne: '-y+y' }); B.kiste(M[stein], x, z, b + 0.24, t + 0.24, y1 - 0.45, y1, { ton: ton.map(v => v * 1.1), fase: 0.1, ohne: '' }); };
  klotz(-18, -14, 8, 8, 3, 'stein'); klotz(-18, -22, 8, 8, 6, 'stein2'); klotz(-10, -24, 8, 6, 9, 'stein3'); klotz(18, 18, 10, 10, 4, 'stein');
  // Ringe im Pflaster
  for (const [r0, r1, h] of [[3.4, 4, 0.44], [9.6, 10, 0.4], [21.4, 22.4, 0.42]]) for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2, c = (i + (r0 > 20 ? 0.72 : 1)) / 48 * Math.PI * 2, P = (w, r) => [Math.sin(w) * r, 0.03, Math.cos(w) * r];
    B.flaeche(linien, [P(a, r1), P(c, r1), P(c, r0), P(a, r0)], [h, h, h * 1.05]);
  }
  for (const [x, z] of [[25, -24], [25, -8], [-25, 8], [-25, 25], [8, 26], [-8, 26], [26, 6], [8, -27], [12, 1], [-12, 1], [9, -15], [-9, -14], [9, 17], [-10, 17]]) { H.laterne(x, 0, z, { h: 4.6, r: 13 }); festeSaeule(welt, V(x, 2.2, z), 2.2, 0.12); }
  for (const [x, z, dreh] of [[25, -16, Math.PI / 2], [-25, 16.5, Math.PI / 2], [0, 27, 0]]) { H.kuebel(x, z, 0, { b: 7, t: 1.3, dreh }); fest(x, z, dreh ? 1.3 : 7, dreh ? 7 : 1.3, 0, 0.6); }

  // Lauf-Wände unten an den vier Häusern, die zum Platz zeigen
  const amPlatz = haeuser.filter(h => h.ring === 1 && (h.x === 0 || h.z === 0));
  for (const h of amPlatz) {
    const nx = -Math.sign(h.x), nz = -Math.sign(h.z); let w;
    if (nx) { const fx = h.x + nx * h.b / 2; w = new Laufwand({ x: fx, z: h.z - h.t / 2 + 1 }, { x: fx, z: h.z + h.t / 2 - 1 }, { x: nx, z: 0 }, 0, 18); }
    else { const fz = h.z + nz * h.t / 2; w = new Laufwand({ x: h.x - h.b / 2 + 1, z: fz }, { x: h.x + h.b / 2 - 1, z: fz }, { x: 0, z: nz }, 0, 18); }
    wandMarkieren(gruppe, w); laufwaende.push(w);
  }
  // Erdgeschoss der inneren zwei Ringe: Schaufenster, Eingänge und Wandlaternen (nicht an den Lauf-Wänden)
  for (const h of haeuser.filter(q => q.ring <= 2)) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (amPlatz.includes(h) && nx === -Math.sign(h.x) && nz === -Math.sign(h.z)) continue;
    const len = nx ? h.t : h.b, halb = nx ? h.b / 2 : h.t / 2, n = Math.floor((len - 4) / 4.4), P = u => [h.x + nx * halb + nz * u, h.z + nz * halb - nx * u];
    B.anker = [h.x, h.z];
    for (let i = 0; i < n; i++) { const [x, z] = P((i + 0.5 - n / 2) * 4.4); H.fenster(x, 2.15, z, nx, nz, 3, 2.3, { stoff: M[h.stein], an: H.rnd() < 0.45 }); }
    B.anker = null;
    for (const s of [-1, 1]) { const [x, z] = P(s * (len / 2 - 1.4)); H.laterne(x, 4.9, z, { nx, nz, r: 10 }); }
  }
  // Lichterketten über den Zufahrten zum Platz, Dampf aus den Schächten
  for (const [p, q] of [[[-20, 21, -52], [20, 24, -52]], [[52, 22, -20], [52, 20, 20]], [[-20, 20, 52], [20, 23, 52]], [[-52, 23, 20], [-52, 21, -20]]]) {
    const a = haeuserPunkt(p), b = haeuserPunkt(q); H.lichterkette(a, b, 3, 1.5);
  }
  // nächster Punkt auf einer Hauswand
  function haeuserPunkt([x, y, z]) {
    let best = null, d = 1e9;
    for (const h of haeuser) { const qx = Math.max(h.x - h.b / 2, Math.min(h.x + h.b / 2, x)), qz = Math.max(h.z - h.t / 2, Math.min(h.z + h.t / 2, z)), e = Math.hypot(qx - x, qz - z); if (h.top > y + 1 && e < d) { d = e; best = V(qx, y, qz); } }
    return best;
  }
  H.rauch.push(V(34, 0.1, -36), V(-36, 0.1, 40), V(30, 0.1, 62), V(-62, 0.1, -30), V(64, 0.1, -34));

  // ---------- Schienen: von den Dächern der Eck-Häuser im inneren Ring über die Straße zum Platz hinunter ----------
  for (const h of haeuser.filter(q => q.ring === 1 && q.x !== 0 && q.z !== 0)) {
    const sx = -Math.sign(h.x), sz = -Math.sign(h.z);
    const a = V(h.x + sx * (h.b / 2 - 3), h.top + 1.0, h.z + sz * (h.t / 2 - 3));
    const e = V(sx * -6, 1.4, sz * -6);   // endet kurz vor der Platzmitte, dann geht es fliegend weiter
    const m1 = V().lerpVectors(a, e, 0.35); m1.y = a.y * 0.62 + 2;
    const m2 = V().lerpVectors(a, e, 0.75); m2.y = a.y * 0.2 + 2;
    const s = new Schiene(kurve([a, m1, m2, e], 60)); schienen.push(s);
    // ein Mast am unteren Knick trägt sie
    const l = s.p[s.p.length - 4], masten = [[m2.x, m2.y, m2.z, 0], [l.x, l.y, l.z, 0]]; festeSaeule(welt, V(m2.x, (m2.y - 0.5) / 2, m2.z), (m2.y - 0.5) / 2, 0.3);
    schieneBauen(gruppe, s, { bau: B, masten });
  }

  // ---------- Schräge Türme in der Luft (v0.7): gekippt über den Straßen, oben begehbar, an Seilen aufgehängt ----------
  // a = Mitte der Oberkante am unteren Ende, gier = Richtung nach oben (0 = -z), steig = Neigung (unter STEIG_MAX, also
  // hinauf zu rennen, hinab mit Hangschub), kipp = leichte Querneigung. Orange Kanten oben = zum Laufen, Anker unten an den
  // Seiten = zum Hinschwingen. Der erste steht mit dem Fuß im Platz und ist die Auffahrt.
  const schraeg = [], kante = glut(PALETTE.orange[1], 1.25), unterAnker = [];
  const kippHaus = ([ax, ay, az], gier, steig, kipp, len, stein, breite = 12, dicke = 10) => {
    const q = new T.Quaternion().setFromEuler(new T.Euler(steig * Math.PI / 180, gier * Math.PI / 180, kipp * Math.PI / 180, 'YXZ'));
    const vor = V(0, 0, -1).applyQuaternion(q), hoch = V(0, 1, 0).applyQuaternion(q), quer = V(1, 0, 0).applyQuaternion(q);
    const a = V(ax, ay, az), mitte = a.clone().addScaledVector(vor, len / 2).addScaledVector(hoch, -dicke / 2);
    festerQuader(welt, mitte, { x: breite / 2, y: dicke / 2, z: len / 2 }, q);
    const m = new T.Matrix4().compose(mitte, q, V(1, 1, 1)), ton = H.tonwert(0.06), hell = ton.map(v => v * 1.12), id = 900 + schraeg.length;
    const P = (x, y, z) => V(x, y, z).applyMatrix4(m), X = breite / 2, Y = dicke / 2, Z = len / 2, k = 0.5;
    B.anker = [mitte.x, mitte.z];
    // Seiten und Unterseite mit Fenstern (Stockwerke laufen die Länge entlang), Enden und Oberseite aus Platten
    for (const s of [-1, 1]) fassaden.wand(stein, s > 0 ? [P(X, -Y, Z), P(X, -Y, -Z), P(X, Y, -Z), P(X, Y, Z)] : [P(-X, -Y, -Z), P(-X, -Y, Z), P(-X, Y, Z), P(-X, Y, -Z)], Z, 3.7, 3.7 + dicke, id, ton);
    B.quader(M[stein], m, X - 0.01, Y, Z, { ton, fase: 0.02, ohne: '+x-x' });
    // Rippen quer um den Turm, Randsteine an der Laufkante, darauf die orange Linie
    for (let z = -Z + 6; z < Z - 3; z += 11.6) B.quader(M[stein], new T.Matrix4().makeTranslation(0, -0.25, z).premultiply(m), X + 0.2, Y - 0.15, 0.45, { ton: hell, fase: 0.12, ohne: '+y' });
    for (const s of [-1, 1]) {
      B.quader(M[stein], new T.Matrix4().makeTranslation(s * (X - 0.1), Y - 0.35, 0).premultiply(m), 0.3, 0.38, Z + 0.1, { ton: hell, fase: 0.08, ohne: '' });
      B.quader(kante, new T.Matrix4().makeTranslation(s * (X - 0.1), Y + 0.06, 0).premultiply(m), 0.09, 0.04, Z, { fase: 0, ohne: '-y' });
      B.quader(M[stein], new T.Matrix4().makeTranslation(0, -k, s * (Z - 0.3)).premultiply(m), X + 0.2, Y - k + 0.1, 0.5, { ton: hell, fase: 0.12, ohne: '+y' });
    }
    // Anker unter den Seitenkanten, alle ~18 m
    for (let t = 10; t < len - 4; t += 18) for (const sx of [-1, 1]) {
      const p = a.clone().addScaledVector(vor, t).addScaledVector(quer, sx * (breite / 2 + 1.6)).addScaledVector(hoch, -dicke - 0.6);
      unterAnker.push(p); B.balken(M.eisen, p.clone().add(V(0, 0.62, 0)), p.clone().addScaledVector(quer, -sx * 2.2).addScaledVector(hoch, 0.9), 0.14);
    }
    // Trageseile von den vier oberen Ecken zu den nächsten Türmen
    for (const s of [-1, 1]) for (const z of [-Z + 2, Z - 2]) {
      const p = P(s * (X + 0.1), Y - 0.5, z); if (p.y < 12) continue;
      const w = haeuserPunkt([p.x, p.y + 20, p.z]); if (w && w.distanceTo(p) < 60) { H.kabel(p, w, 0.6, 0.1); B.quader(M.eisen, new T.Matrix4().setPosition(w), 0.5, 0.5, 0.5, { fase: 0.1, ohne: '' }); }
    }
    B.anker = null;
    const oben = a.clone().addScaledVector(vor, len);
    schraeg.push({ a, oben, vor, hoch, len, breite, dicke });
    return { a, oben, vor, hoch };
  };
  const k1 = kippHaus([-32, 0, -10], 0, 24, 0, 84, 'stein2');             // Auffahrt vom Platz nach Norden, endet bei ~34 m in der Luft
  kippHaus([32, 30, 52], 180, 20, -6, 76, 'stein');                       // über der Straße im Südosten, schwebend
  const k3 = kippHaus([-50, 66, 32], 90, 22, 8, 90, 'stein3');            // nach Westen, hoch
  kippHaus([96, 42, 22], 0, 23, 0, 86, 'stein2');                         // Ost-Straße nach Norden
  const k5 = kippHaus([-20, 108, -96], -90, 18, 10, 96, 'stein', 14);     // ganz oben quer über die Nordstraße
  kippHaus([-96, 70, 60], 180, 30, -5, 70, 'stein3');                     // steil, Südwest
  anker.push(...unterAnker);

  // ---------- Gold-Splitter als Ziele: auf Dächern, im Schwung zwischen den Häusern, an den Schienen ----------
  for (const h of haeuser.filter(q => q.ring === 1)) sammel.push(V(h.x, h.top + 1.4, h.z));
  for (const [x, y, z] of [[0, 30, -32], [32, 36, 0], [-32, 24, 0], [0, 42, 32]]) sammel.push(V(x, y, z));
  // oben auf den schrägen Häusern, kurz vor dem Ende
  for (const k of [k1, k3, k5]) sammel.push(k.oben.clone().addScaledVector(k.vor, -6).addScaledVector(k.hoch, 1.4));

  // ---------- Himmel, ferne Stadt, Licht ----------
  H.ferne(gruppe, { innen: 262, mitte: 470, aussen: 1150 });
  ankerFeld(gruppe, anker, { lichter, weit: 160 });
  fassaden.bauen(gruppe);
  H.fertig(gruppe);
  lichter.bauen(gruppe);
  rauchBauen(gruppe, H.rauch);
  himmelsLaternen(gruppe);
  const kuppel = himmelBauen(szene);
  WELT.dunstOben.value = 20; WELT.dunstUnten.value = -16;   // Dunst liegt in den Straßen, oben ist die Luft klar
  if (grafik) {
    grafik.nachtLicht(MOND, { mitte: V(0, 70, 0), feld: 270, weit: 420, zahlen: WELT.lampenZahl });
    grafik.kamera.far = 1800; grafik.kamera.near = 0.08; grafik.kamera.updateProjectionMatrix();
  }
  const bild = (dt, kamera, fuss) => { WELT.zeit.value += dt; kuppel.position.copy(kamera.position); lichter.bild(kamera, fuss); };
  return { gruppe, plattformen: [], parkour: null, anker, laufwaende, schienen, sammel, schraeg, bild };
}
