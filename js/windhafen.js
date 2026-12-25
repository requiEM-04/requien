// Zweites Viertel „Windhafen“ (v0.12): der Luftschiffhafen nördlich vom Glockenturm. Statt Dächern lange Kais über den Wolken,
// Speicher mit Tonnendächern, zwei Kräne, ein Schiff im Bau, der „Nachtfalter“ am Pier und der Leuchtturm als Wahrzeichen.
// Eigene Bewegungsmomente: Aufwinde, Sprungtücher (auch die Hülle des Schiffs federt), Segel als Lauf-Wände, Fähren.
// Ein Rundweg ohne Sackgasse: Zollkai → Speicher → Segelgasse → Nordmole → Leuchtturm → große Schiene zurück zum Zollkai,
// in der Mitte Pier → Schiff → Windturm → Hülle → Kran, im Osten Werftkai → Rippen → Kran → Fähre zum Leuchtturm.
// Maße wie im Glockenhof aus den echten Tempo-Werten. Alles liegt nördlich von z = -128, der Glockenhof endet bei -118.
import * as T from 'drei';
import { festerQuader, festeSaeule, festesNetz, Plattform } from './physik.js?v=v0.17';
import { Bau, rechteck, vieleck } from './baukasten.js?v=v0.17';
import { Bauwerke } from './bauwerke.js?v=v0.17';
import { bauplatz, SOCKEL } from './bauplatz.js?v=v0.17';
import { Sprungtuch } from './wind.js?v=v0.17';
import { PALETTE } from './farben.js?v=v0.17';
import { WELT, toon, glut, dunst } from './stoffe.js?v=v0.17';
import { huelleBauen, huelleForm, huelleOben, rumpfBauen, segeltuch, takelBauen } from './luftschiff.js?v=v0.17';

const V = (x, y, z) => new T.Vector3(x, y, z);
export const HAFEN = { name: 'Windhafen', unter: 'Der Wind trägt dich nach oben', ab: -128, start: { p: new T.Vector3(-46, 32.05, -142.5), blick: 0.15 } };
const KAI = 32, ST = { ton: [0.5, 0.5, 0.52] }, HELL = [0.6, 0.6, 0.6], HOLZ = [0.58, 0.55, 0.54];

export function hafenBauen({ gruppe, welt, lichter, anker, laufwaende, schienen, sammel, sterne, winde, tuecher, plattformen }) {
  const H = new Bauwerke({ saat: 4711, lichter }), B = H.bau, M = H.M;
  const { fest, kasten, steg, laufwandX, ausleger, mast, schiene, gold, stern, aufwind, stube } = bauplatz({ gruppe, welt, H, anker, laufwaende, schienen, sammel, sterne, winde });
  const tuch = (x, z, b, t, y, hoch) => tuecher.push(new Sprungtuch({ gruppe, welt, H, x, z, b, t, y, hoch }));
  // Anker, der an einem Seil von oben hängt
  const haengen = (x, y, z, oben) => { B.balken(M.eisen, V(x, oben, z), V(x, y + 0.6, z), 0.07); B.kiste(M.eisen, x, z, 0.5, 0.5, oben - 0.3, oben + 0.1, { ohne: '', fase: 0.06 }); anker.push(V(x, y, z)); };

  // Kai: Bohlen auf einer Steinkante, darunter Bögen auf Pfeilern bis in die Wolken; poller = Laternen und Poller am Rand
  const kai = (x, z, b, t, y, { poller = true } = {}) => {
    fest(x, z, b, t, y - 3, y);
    B.kiste(M.holz, x, z, b - 0.9, t - 0.9, y - 0.2, y, { ton: HOLZ, fase: 0 });
    for (const s of [-1, 1]) { B.kiste(M.stein2, x, z + s * (t / 2 - 0.25), b, 0.55, y - 1.0, y + 0.06, { ton: HELL, fase: 0.08, ohne: '' }); B.kiste(M.stein2, x + s * (b / 2 - 0.25), z, 0.55, t, y - 1.0, y + 0.06, { ton: HELL, fase: 0.08, ohne: '' }); }
    const laengs = b >= t, L = Math.max(b, t), Q = Math.min(b, t) - 0.7, n = Math.max(1, Math.round(L / 11)), s = (L - 0.7) / n, dreh = laengs ? 0 : Math.PI / 2, hb = Math.min(s * 0.62 + 1.6, 9);
    for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * (L - 0.7); B.bogen(M.stein2, new T.Matrix4().makeRotationY(dreh).setPosition(x + (laengs ? u : 0), y - 0.6 - hb, z + (laengs ? 0 : u)), s, hb, Q, s * 0.74, hb - s * 0.37 - 0.7, { ...ST, teile: 8 }); }
    for (let i = 0; i <= n; i++) { const u = (i / n - 0.5) * (L - 0.7 - s * 0.2), px = x + (laengs ? u : 0), pz = z + (laengs ? 0 : u), w = s * 0.24; B.kiste(M.stein2, px, pz, laengs ? w : Q, laengs ? Q : w, -26, y - 0.6 - hb, { ...ST, fase: 0.12 }); B.kiste(M.stein2, px, pz, (laengs ? w : Q) + 0.5, (laengs ? Q : w) + 0.5, y - 1.2 - hb, y - 0.7 - hb, { ton: HELL, ohne: '', fase: 0.1 }); }
    if (!poller) return;
    B.fein = true;
    for (let u = -L / 2 + 3; u < L / 2 - 2; u += 6.5) for (const v of [-1, 1]) { const d = (Math.min(b, t) / 2 - 0.3) * v; B.rund(M.eisen, x + (laengs ? u : d), z + (laengs ? d : u), 0.2, 0.15, y, y + 0.5, { seiten: 8 }); B.rund(M.eisen, x + (laengs ? u : d), z + (laengs ? d : u), 0.26, 0.24, y + 0.42, y + 0.56, { seiten: 8 }); }
    B.fein = false;
  };
  const kiste = (x, z, y, g, dreh = 0) => { festerQuader(welt, V(x, y + g / 2, z), { x: g / 2, y: g / 2, z: g / 2 }, new T.Quaternion().setFromAxisAngle(V(0, 1, 0), dreh)); B.kiste(M.holz, x, z, g, g, y, y + g, { dreh, ton: H.tonwert(0.14), fase: 0.05 }); for (const f of [0.02, 0.86]) B.kiste(M.eisen, x, z, g + 0.05, g + 0.05, y + g * f, y + g * (f + 0.12), { dreh, ohne: '', fase: 0.02 }); };

  // ================= Zollkai (Süden): 70 m gerade, die Ankunft =================
  kai(-45, -146, 70, 12, KAI);
  for (const [x, z] of [[-77, -151.2], [-56, -140.8], [-43, -151.2], [-34, -140.8], [-22, -151.2]]) H.laterne(x, KAI, z, { h: 3, r: 9 });
  // Zollhaus: schmales Haus mit Uhrgiebel an der Nordkante
  fest(-66, -149.3, 10, 5, KAI, KAI + 6); H.haus(-66, -149.3, 10, 5, KAI + 6, { unten: KAI, stein: 'stein3', bogen: true, fensterAb: 3.2, reihe: 9, lisenen: false, dach: 'walm', dachStoff: 'metall', hoehe: 3.4 });
  H.fahne(-61, KAI + 5.4, -146.8, 0, 1, { w: 1.2, h: 3.4, stoff: 'metall' }); H.fahne(-71, KAI + 5.4, -146.8, 0, 1, { w: 1.2, h: 3.4, stoff: 'metall' });
  for (const [x, z, g, d] of [[-24, -150.2, 1.6, 0.1], [-26, -150.4, 1.3, 0.5], [-24.2, -148.4, 1.1, 0.8], [-40, -150.6, 1.5, 0.2], [-55.5, -150.6, 1.4, 0.3]]) kiste(x, z, KAI, g, d);
  aufwind(-16, -146, KAI, 57);
  gold(-76, KAI + 1.4, -142); gold(-40, KAI + 1.4, -146); gold(-16, 51, -146);
  // Hinüber vom Glockenhof: Schiene vom Norddach, Anker-Kette über der Lücke, Fähre vom Garten-Dach
  schiene([V(5, 40.2, -116.5), V(5, 39.8, -127), V(-1, 38, -135), V(-12, 35.2, -141), V(-28, 33.4, -144.5)], 30, { masten: [[5, 39.8, -127, -30]] });
  gold(-1, 39.4, -135);
  mast(-50, -121, 61); ausleger(V(-50, 61, -121), V(-45, 57, -121)); mast(-13, -124, 61); ausleger(V(-13, 61, -124), V(-17, 57, -126));
  // ================= Speicherkai (Westen): drei Speicher mit Tonnendach =================
  const speicher = (x, z, b, t, y, h, nr) => {
    fest(x, z, b, t, SOCKEL, y);
    H.haus(x, z, b, t, y, { stein: nr % 2 ? 'stein3' : 'stein2', bogen: true, fensterAb: 4.6, fw: 1.5, fh: 2.4, abstand: 4.2, reihe: 6.4, lisenen: true, rand: false, frei: nr === 1 ? [[-1, 0]] : [] });
    // Tonne: Kreisbogen über die Breite, begehbar bis zum First (flacher als 46°)
    const R = (b * b / 4 + h * h) / (2 * h), a0 = Math.asin(b / 2 / R), N = 12, pos = [], P = (i, zz, r = R) => { const a = -a0 + 2 * a0 * i / N; return [x + Math.sin(a) * r, y + h - R + Math.cos(a) * r, zz]; }, z0 = z - t / 2, z1 = z + t / 2;
    B.anker = [x, z];
    for (let i = 0; i < N; i++) { const q = [P(i, z1), P(i + 1, z1), P(i + 1, z0), P(i, z0)]; B.flaeche(M.metall, q, i % 2 ? [0.47, 0.47, 0.47] : [0.52, 0.52, 0.52]); pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
    for (const [zz, s] of [[z1, 1], [z0, -1]]) { const g = [...Array.from({ length: N + 1 }, (_, i) => P(i, zz))]; B.flaeche(M.stein3, s > 0 ? g.reverse() : g, [0.5, 0.48, 0.48]); }
    // Rippen aus Eisen, First mit Oberlicht-Band
    for (let k = 0; k <= 5; k++) { const zz = z0 + 0.2 + (t - 0.4) * k / 5; for (let i = 0; i < N; i++) B.balken(k % 5 ? M.metall : M.stein3, V(...P(i, zz, R + 0.02)), V(...P(i + 1, zz, R + 0.02)), k % 5 ? 0.22 : 0.5, 0.12, { ton: [0.62, 0.62, 0.62] }); }
    B.anker = null;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); festesNetz(welt, g, true);
    // rundes Giebelfenster, von innen hell
    for (const s of [-1, 1]) { const zz = z + s * (t / 2 + 0.05); B.flaeche(M.glut, Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2 * s; return [x + Math.cos(a) * 0.95, y + h * 0.45 + Math.sin(a) * 0.95, zz]; }), [0.45, 0.45, 0.45]); for (const u of [0, 1.05, 2.1]) B.balken(M.eisen, V(x - Math.cos(u) * 1.05, y + h * 0.45 - Math.sin(u) * 1.05, zz + s * 0.05), V(x + Math.cos(u) * 1.05, y + h * 0.45 + Math.sin(u) * 1.05, zz + s * 0.05), 0.09); }
  };
  speicher(-100, -162, 16, 20, 35, 2.8, 0); speicher(-100, -185, 16, 19, 36, 2.8, 1); speicher(-100, -208, 16, 20, 35, 2.8, 2);
  tuch(-85.4, -146, 5, 6, 31.4, 8);
  gold(-86, 39.5, -149); gold(-100, 39.2, -162); gold(-100, 41.2, -173.8); gold(-100, 39.2, -208);
  H.lichterkette(V(-92.2, 34, -153), V(-80, 35, -150.5), 1.2);

  // Verladebühne am mittleren Speicher: Sprungtuch hinaus zum Wetterballon
  tuch(-112, -185, 7.4, 6, 34.6, 10);
  mast(-124, -203, 60); ausleger(V(-124, 60, -203), V(-122, 56, -195));
  { // Wetterballon: vertäuter Korb weit draußen
    const X = -138, Z = -186, Y = 41; fest(X, Z, 3.6, 3.6, Y - 0.4, Y); korbBauen(B, M, X, Y, Z, 1.8);
    huelleBauen(B, M, { x: X, y: Y + 9.5, z: Z, l: 5.6, r: 3.8 }, { laengs: 12, rund: 12 }); B.balken(M.eisen, V(X, Y - 0.4, Z), V(X + 14, -20, Z + 4), 0.07);
    H.lichter.laterne(V(X, Y + 3, Z), 7, 1.6); stern(X, Y + 1.5, Z, 'Der Wetterballon'); }

  // ================= Segelgasse: zwei Segel als Lauf-Wände hinüber zur Nordmole =================
  const segel = (x, z0, z1, y0, y1, seite) => {
    fest(x - seite * 0.15, (z0 + z1) / 2, 0.3, Math.abs(z1 - z0), y0, y1);
    const n = 8, st = segeltuch(), beid = toon('hell', { ton: true, muster: null, beidseitig: true });
    for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, t = i % 2 ? 0.43 : 0.37, q = [[x - 0.02 * seite, y0, a], [x - 0.02 * seite, y0, b], [x - 0.02 * seite, y1, b], [x - 0.02 * seite, y1, a]]; B.flaeche(beid, seite * (z1 - z0) > 0 ? [...q].reverse() : q, [t, t, t]); }
    for (const z of [z0, z1]) { B.rund(M.holz, x - seite * 0.2, z, 0.34, 0.2, -26, y1 + 5, { seiten: 8 }); H.knauf(x - seite * 0.2, y1 + 5, z, 0.16); B.balken(M.eisen, V(x - seite * 0.2, y1 + 4.4, z), V(x - seite * 0.2, y1, (z0 + z1) / 2), 0.05); }
    for (const y of [y0, y1]) B.balken(M.holz, V(x - seite * 0.2, y, z0), V(x - seite * 0.2, y, z1), 0.26);
    laufwandX(x, Math.max(z0, z1), Math.min(z0, z1), y0, y1, seite); void st;
  };
  segel(-103, -222, -238, 32, 46, 1); segel(-100, -235, -251, 32, 46, -1);
  gold(-102, 38.4, -230); gold(-101, 38.4, -245);
  kai(-88, -258, 34, 12, KAI);
  H.laterne(-104, KAI, -263.2, { h: 3 }); H.laterne(-88, KAI, -252.8, { h: 3 }); for (const [x, z, g, d] of [[-96, -262.4, 1.5, 0.2], [-94, -262.6, 1.2, 0.7]]) kiste(x, z, KAI, g, d);
  gold(-90, KAI + 1.4, -258);

  // ================= Leuchtturm: Wahrzeichen und höchster Punkt =================
  const LX = -56, LZ = -270, acht = vieleck(16, 1), GAL = 74;
  { const T1 = (st, stufen, ton = [0.6, 0.58, 0.58], o = {}) => B.turm(st, LX, LZ, acht, stufen, { ton, ...o });
    welt.createCollider; festeSaeule(welt, V(LX, (SOCKEL + 31) / 2, LZ), (31 - SOCKEL) / 2, 12.6); festeSaeule(welt, V(LX, 50, LZ), 24, 5.9);
    B.anker = [LX, LZ];
    T1(M.stein2, [[13.6, -30], [12.9, 24], [12.4, 30.2]], [0.5, 0.5, 0.52], { deckel: false }); T1(M.stein2, [[12.9, 30.2], [13, 30.4], [13, 31]], HELL);
    // Schaft: heller Stein mit zwei Patina-Bändern, nach oben schlanker
    T1(M.stein, [[6.7, 31], [6.5, 32.4], [6.1, 32.6], [5.9, 44]], undefined, { deckel: false }); T1(M.metall, [[6.0, 44], [5.8, 49]], [0.5, 0.5, 0.5], { deckel: false }); T1(M.stein, [[5.8, 49], [5.4, 60]], undefined, { deckel: false }); T1(M.metall, [[5.5, 60], [5.35, 65]], [0.5, 0.5, 0.5], { deckel: false }); T1(M.stein, [[5.35, 65], [5.2, 71], [6.4, 72.6], [8.4, 73.2], [8.6, 73.4], [8.6, GAL]], undefined);
    for (const [y, w0] of [[36, 0.2], [41, 1.9], [54, 3.4], [58, 5.0], [68.5, 0.9]]) for (const w of [w0, w0 + 2.4]) { const r = (y < 44 ? 5.95 : y < 60 ? 5.62 : 5.25) * Math.cos(Math.PI / 16), k = Math.round(w / (Math.PI / 8)) * Math.PI / 8; H.fenster(LX + Math.sin(k) * r, y, LZ + Math.cos(k) * r, Math.sin(k), Math.cos(k), 1.0, 1.9, { art: 'bogen', an: true, stoff: M.stein }); }
    // Galerie (fest) mit Geländer, Laternenhaus auf acht Pfosten, Kuppel
    festeSaeule(welt, V(LX, GAL - 0.5, LZ), 0.5, 8.4); festeSaeule(welt, V(LX, 82.5, LZ), 0.5, 4.6);
    for (let i = 0; i < 8; i++) { const w = (i + 0.5) / 8 * Math.PI * 2, x = LX + Math.sin(w) * 4.1, z = LZ + Math.cos(w) * 4.1; festeSaeule(welt, V(x, 78, z), 4, 0.2); B.rund(M.metall, x, z, 0.24, 0.2, GAL, 82, { seiten: 8, ton: HELL }); }
    T1(M.metall, [[4.3, GAL], [4.3, GAL + 0.25]], [0.55, 0.55, 0.55]); T1(M.metall, [[4.6, 81.6], [5.1, 82], [5.1, 82.5], [4.7, 82.9], [4.4, 84.2], [3.4, 86], [1.8, 87.2], [0.4, 87.8]], [0.5, 0.5, 0.5], { grat: 0.16 });
    H.knauf(LX, 87.8, LZ, 0.5);
    B.rund(M.eisen, LX, LZ, 0.5, 0.4, GAL, 77.2, { seiten: 8 }); B.turm(M.glut, LX, LZ, vieleck(8, 1), [[0.7, 77.2], [1.25, 77.8], [1.25, 79.6], [0.7, 80.2]], {}); for (const y of [77.2, 78.7, 80.2]) B.rund(M.metall, LX, LZ, 1.36, 1.36, y, y + 0.12, { seiten: 8 });
    lichter.laterne(V(LX, 78.7, LZ), 13, 4.2);
    B.anker = null;
    stern(LX, 75.6, LZ - 2.6, 'Das Laternenhaus');
  }
  // Ringbalkon auf halber Höhe, darüber Tritte in einer Schraube, je 3,3 m höher; die letzten liegen weiter außen, damit die Galerie nicht im Weg ist
  festeSaeule(welt, V(LX, 50.6, LZ), 0.4, 9); B.turm(M.stein, LX, LZ, acht, [[5.9, 48.4], [8.6, 50.2], [9.1, 50.4], [9.1, 51]], { ton: HELL });
  const signal = toon('orange', { leucht: 0.95, lampen: false });
  for (let k = 0; k < 6; k++) {
    const w = 0.4 + k * 0.72, y = 54.4 + k * 3.3, r = 8.2 + Math.max(0, k - 3) * 1.2, x = LX + Math.sin(w) * r, z = LZ + Math.cos(w) * r, q = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), w);
    festerQuader(welt, V(x, y - 0.2, z), { x: 1.7, y: 0.2, z: 1.7 }, q); B.kiste(M.holz, x, z, 3.4, 3.4, y - 0.22, y, { dreh: w, ton: HOLZ, fase: 0.04, ohne: '' }); B.kiste(signal, x, z, 3.46, 3.46, y - 0.2, y - 0.06, { dreh: w, ohne: '-y+y', fase: 0 });
    for (const s of [-1, 1]) { const dx = Math.cos(w) * s * 1.2, dz = -Math.sin(w) * s * 1.2; B.balken(M.eisen, V(x + dx, y - 0.25, z + dz), V(LX + Math.sin(w) * 5.2 + dx * 0.7, y - 3, LZ + Math.cos(w) * 5.2 + dz * 0.7), 0.15); }
  }
  aufwind(-73.4, -256.4, KAI, 61); H.laterne(-47, 31, -262.6, { h: 3 }); H.laterne(-64.4, 31, -278.4, { h: 3 });
  gold(LX, 32.4, LZ + 9.4); gold(-73.4, 47, -256.4); gold(LX - 7.4, 52.4, LZ - 2); gold(LX + Math.sin(1.84) * 8.2, 65.7, LZ + Math.cos(1.84) * 8.2); gold(LX + 6.4, GAL + 1.4, LZ + 1);
  ausleger(V(LX + 5, 70.6, LZ + 4), V(LX + 12, 68, LZ + 11));
  // Die große Schiene: von der Galerie in weitem Bogen am Schiff vorbei hinunter auf den Zollkai
  schiene([V(-62, 75.3, -261.6), V(-74, 72, -253), V(-83.5, 64.5, -236), V(-87, 55.5, -213), V(-87.2, 47.5, -192), V(-85.6, 40.8, -171), V(-83, 36.6, -156), V(-77, 34.2, -145.4), V(-64, 33.3, -144.2)], 90, { masten: [[-87, 55, -212, -30], [-85.5, 41, -171.6, -30]] });
  gold(-83.5, 65.7, -236); gold(-86.9, 46.6, -188.5);

  // ================= Pier und „Nachtfalter“: das große Schiff =================
  kai(-50, -164, 6, 24, KAI, { poller: false }); H.laterne(-52.6, KAI, -158, { h: 3 }); H.laterne(-47.4, KAI, -170, { h: 3 });
  tuch(-50, -179, 5.4, 5.4, 31.8, 11);
  const schiff = { x: -50, y: 44, z: -192, l: 21, b: 4.8, t: 6.4 }, hu = { x: -50, y: 63, z: -192, l: 33, r: 9.6 };
  rumpfBauen(B, M, schiff); huelleBauen(B, M, hu); takelBauen(B, M, schiff, hu);
  fest(-49, -192, 36, 9.0, 41.5, 44); fest(-68.6, -192, 3.6, 5.4, 42.5, 44); fest(-49, -192, 34, 5, 38.4, 41.5);
  festesNetz(welt, huelleForm(hu), true);
  tuecher.push({ hoch: 7, traegt: f => { const y = huelleOben(hu, f.x, f.z); return y != null && y > hu.y + hu.r * 0.62 && Math.abs(f.y - y) < 0.6; } });
  // Kajüte am Heck, Tür nach hinten: von vorn sieht man sie nicht
  stube(-39, -192, 5, 5, 44, 3, 1, 0, { stoff: M.holz, dach: 'walm', dachStoff: 'metall', hoehe: 1.3 }); stern(-39.4, 45.3, -192, 'Die Kajüte des Kapitäns');
  B.balken(M.holz, V(-60, 44, -192), V(-60, 54, -192), 0.4); H.laterne(-66.4, 44, -192, { h: 2.2, r: 8 }); H.laterne(-31, 44, -188.6, { h: 2.4, r: 8 }); kiste(-54, -194.6, 44, 1.3, 0.2); kiste(-55.6, -194.4, 44, 1.1, 0.6);
  gold(-50, 41.5, -179); gold(-65, 45.4, -192); gold(-50, 74.4, -192); gold(-68, 72.6, -192);
  mast(-82, -205, 62); ausleger(V(-82, 62, -205), V(-80, 55, -196));
  // Windturm am Heck: runder Turm, dessen Schacht bis über die Hülle trägt
  steg(V(-29.4, 44, -192), V(-18.2, 42, -192), 2);
  { const X = -14, Z = -192, R = vieleck(12, 1); festeSaeule(welt, V(X, (SOCKEL + 42) / 2, Z), (42 - SOCKEL) / 2, 4.3); B.anker = [X, Z];
    B.turm(M.stein3, X, Z, R, [[4.6, -28], [4.0, 38], [4.5, 39.6]], { ton: [0.52, 0.5, 0.5], deckel: false }); B.turm(M.stein3, X, Z, R, [[4.5, 39.6], [4.6, 39.8], [4.6, 42]], { ton: HELL });
    for (const y of [20, 27, 34]) for (const k of [0, 3, 6, 9]) { const w = (k + 0.0) / 12 * Math.PI * 2, r = 4.1 * Math.cos(Math.PI / 12); H.fenster(X + Math.sin(w) * r, y, Z + Math.cos(w) * r, Math.sin(w), Math.cos(w), 0.9, 1.7, { art: 'bogen', stoff: M.stein3 }); }
    B.anker = null; aufwind(X, Z, 42, 79, 2.3); gold(X, 62, Z); }
  // ================= Kran am Zollkai: Ausleger über Pier und Werft =================
  const kran = (x, z, links, rechts, y, haken) => {
    const h = 1.7, P = (i, yy) => V(x + [-h, h, h, -h][i % 4], yy, z + [-h, -h, h, h][i % 4]);
    fest(x, z, h * 2, h * 2, SOCKEL, y - 1.4);
    for (let i = 0; i < 4; i++) B.balken(M.eisen, P(i, -26), P(i, y - 1.2), 0.3);
    for (let yy = -8, k = 0; yy < y - 4; yy += 4.6, k++) for (let i = 0; i < 4; i++) { B.balken(M.eisen, P(i, yy), P(i + 1, yy), 0.16); B.balken(M.eisen, P(i + (k % 2), yy), P(i + 1 - (k % 2), yy + 4.6), 0.12); }
    // Ausleger: Laufsteg oben (fest), Fachwerk darunter, Spitze mit Abspannung
    const m = (links + rechts) / 2, L = rechts - links; fest(m, z, L, 1.8, y - 0.4, y);
    B.kiste(M.holz, m, z, L, 1.5, y - 0.12, y, { ton: HOLZ, fase: 0, ohne: '' }); for (const s of [-1, 1]) B.balken(M.eisen, V(links, y - 0.2, z + s * 0.85), V(rechts, y - 0.2, z + s * 0.85), 0.24, 0.34); B.balken(M.eisen, V(links + 2, y - 2.1, z), V(rechts - 2, y - 2.1, z), 0.24);
    const n = Math.round(L / 3.2); for (let i = 0; i < n; i++) { const a = links + L * i / n, c = links + L * (i + 1) / n; for (const s of [-1, 1]) { B.balken(M.eisen, V(a, y - 0.3, z + s * 0.8), V((a + c) / 2, y - 2.1, z), 0.1); B.balken(M.eisen, V((a + c) / 2, y - 2.1, z), V(c, y - 0.3, z + s * 0.8), 0.1); } }
    for (const s of [-1, 1]) { B.balken(M.eisen, V(x + s * 1.2, y, z - 1.1), V(x, y + 9, z), 0.24); B.balken(M.eisen, V(x + s * 1.2, y, z + 1.1), V(x, y + 9, z), 0.24); }
    for (const e of [links + 3, rechts - 3]) B.balken(M.eisen, V(x, y + 9, z), V(e, y + 0.2, z + 0.85), 0.09); H.knauf(x, y + 9, z, 0.24); lichter.schein(V(x, y + 9.6, z), 1.6, PALETTE.lampe[1], 0.8);
    B.kiste(M.metall, x, z + 2.4, 2.6, 2.2, y - 4.4, y - 1.6, { ohne: '', fase: 0.12 }); H.fenster(x, y - 3, z + 3.5, 0, 1, 1.7, 1.2, { an: true, einfach: true, stoff: M.metall });
    for (const [hx, hy] of haken) haengen(hx, hy, z, y - 2.1);
  };
  kran(-22, -166, -58, 10, 65, [[-50, 55], [-34, 54], [-4, 54]]);
  gold(-56, 66.4, -166); gold(8, 66.4, -166); gold(-42, 42, -168);
  // ================= Werft (Osten): ein Schiff im Bau, durch dessen Rippen man schwingt =================
  kai(3, -158, 22, 12, 30); H.laterne(13, 30, -152.8, { h: 3 }); H.laterne(-6.6, 30, -163.2, { h: 3 }); for (const [x, z, g, d] of [[10, -154, 1.6, 0.2], [11.8, -154.4, 1.2, 0.6], [10.4, -154.2, 0, 0]]) if (g) kiste(x, z, 30, g, d);
  gold(12, 31.4, -160);
  const DX = 3, kiel = [[-165, -174], [-187, -198], [-211, -221]];
  for (const [a, b] of kiel) { const z = (a + b) / 2, t = a - b; fest(DX, z, 5, t, 27.4, 28); B.kiste(M.holz, DX, z, 5, t, 27.7, 28, { ton: HOLZ, fase: 0.05, ohne: '' }); for (const s of [-1, 0, 1]) B.kiste(M.holz, DX + s * 2, z, 0.4, t + 0.8, 27.1, 27.7, { ohne: '' }); }
  B.balken(M.holz, V(DX, 26.8, -163), V(DX, 26.8, -223), 0.8, 0.9);
  for (let i = 0; i < 9; i++) {   // Rippen: an den Enden enger
    const z = -166 - i * 6.6, f = Math.sqrt(1 - Math.pow((i - 4) / 5.6, 2)), rx = 10.4 * f, ry = 10.8 * f, cy = 26.6 + ry, N = 18, p = Array.from({ length: N + 1 }, (_, k) => { const w = k / N * Math.PI * 2; return V(DX + Math.sin(w) * rx, cy - Math.cos(w) * ry, z); });
    B.anker = [DX, z]; for (let k = 0; k < N; k++) B.balken(M.holz, p[k], p[k + 1], 0.42, 0.34, { ton: [0.56, 0.54, 0.54], fase: 0.05 }); B.anker = null;
    if (i % 2 === 0) for (const s of [-1, 1]) B.balken(M.eisen, V(DX + s * rx * 0.8, cy - ry * 0.6, z), V(DX + s * 7, -24, z), 0.26);
    if (i % 3 === 1) lichter.laterne(V(DX + rx * 0.86, cy, z), 8, 1.3), B.kiste(M.glut, DX + rx * 0.9, z, 0.3, 0.3, cy - 0.3, cy + 0.2, { ohne: '' });
  }
  for (let k = 0; k < 10; k++) { const w = (k + 0.5) / 10 * Math.PI * 2; if (Math.abs(w) < 0.4) continue; for (let i = 0; i < 8; i++) { const q = j => { const f = Math.sqrt(1 - Math.pow((j - 4) / 5.6, 2)); return V(DX + Math.sin(w) * 10.5 * f, 26.6 + 10.8 * f - Math.cos(w) * 10.9 * f, -166 - j * 6.6); }; B.balken(M.holz, q(i), q(i + 1), 0.2, 0.2, { ton: [0.5, 0.48, 0.48] }); } }
  haengen(DX, 45, -181, 47.6); haengen(DX, 45, -205, 47.6);
  gold(DX, 32.6, -180.5); gold(DX, 29.4, -192.5); gold(DX, 32.6, -204.5);
  // Unter dem Kiel: ein Werkboden, den man nur findet, wenn man hinunterfällt oder hinunterschaut; der Aufwind bringt zurück
  { const z = -177, y = 16; fest(DX, z, 7, 13, y - 0.5, y); B.kiste(M.holz, DX, z, 7, 13, y - 0.25, y, { ton: [0.52, 0.5, 0.5], ohne: '', fase: 0.05 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.balken(M.eisen, V(DX + sx * 3.2, y, z + sz * 6), V(DX + sx * 2.2, 27.2, z + sz * 7.5), 0.1);
    aufwind(DX, -181, y, 38, 1.7); stern(DX, y + 1.4, -172.6, 'Der Werkboden unter dem Kiel'); H.laterne(DX - 2.8, y, -171.4, { h: 2.4, r: 8 }); kiste(DX + 2.3, -171.8, y, 1.3, 0.3); }
  // Werft-Ende, zweiter Kran und Fähre zum Leuchtturm
  kai(3, -230, 18, 12, 28); H.laterne(11, 28, -225, { h: 3 }); gold(8, 29.4, -233); for (const [x, z, g, d] of [[-4, -234.4, 1.5, 0.1], [-2.2, -234.6, 1.1, 0.5]]) kiste(x, z, 28, g, d);
  kran(14, -246, -34, 18, 62, [[-4, 50], [-24, 50]]);
  aufwind(8, -228.4, 28, 66, 1.8); gold(-32, 63.4, -246); gold(-14, 39, -246);

  // ================= Fähren: kleine Ballons mit Korb, pendeln langsam =================
  const faehre = (a, b, dauer) => {
    const pl = new Plattform(welt, a, b, { x: 1.8, y: 0.2, z: 1.8 }, dauer, 2.5), C = new Bau({ feld: 5000 });
    korbBauen(C, M, 0, 0.2, 0, 1.8); huelleBauen(C, M, { x: 0, y: 11.2, z: 0, l: 5.4, r: 3.4 }, { laengs: 12, rund: 12, streifen: 2 });
    C.balken(M.eisen, V(0, 7.9, 0), V(0, 6.3, 0), 0.07); C.kiste(M.glut, 0, 0, 0.36, 0.36, 5.8, 6.3, { ohne: '' });
    pl.netz = new T.Group(); C.backen(pl.netz, { schatten: () => false }); for (const n of pl.netz.children) { n.layers.disable(1); n.matrixAutoUpdate = true; }
    pl.netz.position.set(a.x, a.y, a.z); gruppe.add(pl.netz); plattformen.push(pl);
  };
  faehre({ x: -36, y: 35.8, z: -101.6 }, { x: -36, y: 31.8, z: -138 }, 7); gold(-36, 34.4, -130.5);
  faehre({ x: -41, y: 30.8, z: -262 }, { x: -8, y: 27.8, z: -232 }, 8); gold(-24.5, 31, -247);

  // ================= Kulisse: versunkene Dächer, Lichterketten, Schiffe am Himmel =================
  for (const [x, z, b, t, y, d] of [[-70, -172, 9, 8, 6, 'walm'], [-30, -176, 8, 9, 2, 'spitz'], [-76, -222, 10, 9, 4, 'walm'], [-26, -214, 9, 11, 7, 'haube'], [-118, -168, 9, 9, 5, 'spitz'], [-46, -232, 10, 8, 3, 'walm'], [22, -188, 9, 9, 5, 'haube'], [-112, -240, 9, 10, 6, 'walm'], [20, -216, 10, 9, 1, 'walm']]) H.haus(x, z, b, t, y, { unten: -26, schlicht: true, lisenen: false, fensterAb: 3.6, reihe: 3.8, dach: d, dachStoff: 'metall', hoehe: Math.min(b, t) * 0.55, rand: false });
  for (const [p, q, d] of [[[-78, 35.2, -140.8], [-56, 35, -140.8], 1.4], [[-56, 35, -140.8], [-34, 35, -140.8], 1.4], [[-20.4, 40, -164], [-10.6, 34, -153], 1], [[-80, 50, -205], [-92.4, 38, -201], 1.4]]) H.lichterkette(V(...p), V(...q), d);
  for (const [p, q, d] of [[[-79.6, 60, -196], [-82, 58, -205], 0.3], [[-53, 31, -174], [-58, 40, -188], 1], [[-47, 31, -174], [-42, 39, -188], 1], [[-20, 60, -166], [-14, 41, -188], 2]]) H.kabel(V(...p), V(...q), d);

  const netze = H.fertig(gruppe);
  // Ziehende Schiffe: drei kleine Netze, die in weiten Kreisen fahren
  const ziehend = [[-60, -190, 150, 96, 0.010, 0.4], [-20, -120, 215, 118, -0.007, 2.4], [-40, -170, 190, 74, 0.006, 4.2]].map(([x, z, r, y, w, a], i) => {
    const C = new Bau({ feld: 5000 }), g = new T.Group(), o = { x: 0, y: 8, z: 0, l: 15, r: 4.4 };
    huelleBauen(C, M, o, { laengs: 12, rund: 12, streifen: 2 + i % 2, dunkel: true }); rumpfBauen(C, M, { x: 0, y: 0, z: 0, l: 8, b: 1.9, t: 2.6 }, { reling: false });
    C.kiste(M.glut, -7.4, 0, 0.7, 0.7, 0.4, 1.2, { ohne: '' }); C.kiste(M.glut, 7, 0, 0.6, 0.6, 0.3, 1, { ohne: '' });
    C.backen(g, { schatten: () => false }); for (const n of g.children) { n.layers.disable(1); n.matrixAutoUpdate = true; n.receiveShadow = false; }
    gruppe.add(g); return { g, x, z, r, y, w, a };
  });
  const feuer = leuchtfeuer(gruppe, V(LX, 78.7, LZ));
  const bild = dt => {
    const t = WELT.zeit.value;
    for (const s of ziehend) { const a = s.a + t * s.w; s.g.position.set(s.x + Math.cos(a) * s.r, s.y + Math.sin(t * 0.23 + s.a) * 1.6, s.z + Math.sin(a) * s.r); s.g.rotation.y = -a - Math.PI / 2 * Math.sign(s.w) + Math.PI; }
    feuer.bild(dt);
  };
  return { netze, bild, feuer };
}

// Korb: Boden aus Bohlen (Oberkante y), niedriger Rand, vier Seile hinauf
function korbBauen(B, M, x, y, z, h) {
  B.kiste(M.holz, x, z, h * 2, h * 2, y - 0.4, y, { ton: HOLZ, ohne: '', fase: 0.06 });
  B.kiste(toon('orange', { leucht: 0.95, lampen: false }), x, z, h * 2 + 0.05, h * 2 + 0.05, y - 0.26, y - 0.1, { ohne: '+y-y', fase: 0 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { B.rund(M.holz, x + a * (h - 0.12), z + b * (h - 0.12), 0.1, 0.08, y, y + 0.9, { seiten: 6 }); B.balken(M.eisen, V(x + a * (h - 0.12), y + 0.8, z + b * (h - 0.12)), V(x + a * 1.5, y + 8.4, z + b * 1.2), 0.05); }
}

// Leuchtfeuer: zwei Lichtbalken, die sich drehen, sobald es entzündet ist (Belohnung, start.js)
function leuchtfeuer(gruppe, p) {
  const { Fn, abs, float, mix, positionGeometry, positionWorld, smoothstep, uniform, varying, color, vec4, cameraPosition, normalize, dot, normalWorld } = T.TSL;
  const kraft = uniform(0), L = 210, pos = [], uvs = [];
  for (const s of [-1, 1]) for (const [dy, dz] of [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]]) { const a = 1.0, b = 9; for (const [x, q] of [[2, -1], [L, -1], [L, 1], [2, -1], [L, 1], [2, 1]]) { const w = x < 3 ? a : b; pos.push(s * x, q * dy * w, q * dz * w); uvs.push((x - 2) / L, q); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.transparent = true; m.depthWrite = false; m.side = T.DoubleSide; m.blending = T.AdditiveBlending;
  const q = varying(T.TSL.uv());
  m.colorNode = Fn(() => vec4(mix(color(PALETTE.lampe[0]), color(PALETTE.lampe[1]), q.x).mul(smoothstep(1, 0.1, abs(q.y))).mul(float(1).sub(q.x).pow(1.7)).mul(kraft).mul(0.16), 1))();
  const netz = new T.Mesh(g, m); netz.position.copy(p); netz.frustumCulled = false; netz.renderOrder = 4; netz.visible = false; gruppe.add(netz);
  let ziel = 0;
  return { an(sofort) { ziel = 1; netz.visible = true; if (sofort) kraft.value = 1; }, get brennt() { return ziel > 0; }, bild(dt) { if (!ziel) return; kraft.value += (ziel - kraft.value) * Math.min(1, dt * 0.8); netz.rotation.y = WELT.zeit.value * 0.32; } };
}
