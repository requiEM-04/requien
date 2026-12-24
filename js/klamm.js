// Drittes Viertel „Sturmklamm“: eine enge Schlucht zwischen hohen Häusern östlich vom Windhafen, in der der Wind zur Straße wird.
// Der eine Moment: am Tor in den Windstrom springen, mit 36 m/s durch vier Kurven, über die Lücke, die Rampe hinauf und frei durch
// das Auge des großen Windrads. Danach zwei Wege weiter: Hafenschiene in den Windhafen oder Aufwind und Dachschiene zurück zum Tor.
// Darüber eine zweite Ebene aus Dächern, Stegen und Ankern; aus dem Strom kommt man mit jedem Haken dort hinauf.
// Maße: Schlucht 10,4 m breit, Kurven mit 22 m Radius, Boden von 40 m am Tor auf 26 m vor der Rampe. Dachfarbe Schiefer.
import * as T from 'drei';
import { festesNetz, festeSaeule } from './physik.js?v=v0.15';
import { vieleck } from './baukasten.js?v=v0.15';
import { Bauwerke } from './bauwerke.js?v=v0.15';
import { bauplatz, SOCKEL } from './bauplatz.js?v=v0.15';
import { rauchBauen } from './dampf.js?v=v0.15';
import { Strom } from './strom.js?v=v0.15';
import { windradBauen } from './windrad.js?v=v0.15';
import { FARBEN, PALETTE } from './farben.js?v=v0.15';
import { glut, toon } from './stoffe.js?v=v0.15';

const V = (x, y, z) => new T.Vector3(x, y, z);
export const KLAMM = {
  name: 'Sturmklamm', unter: 'Hier ist der Wind die Straße', start: { p: V(108, 40.05, -62), blick: 0 },
  in: p => (p.x > 34 && p.z < -128) || (p.x > 86 && p.z < -52),
};
const HELL = [0.6, 0.6, 0.6], TOR = 40, HALB = 4.7, R = 22;
// Grundriss der Bahn: gerade Stücke und Viertelkreise, dazu das Höhenprofil [Meter ab Tor, Höhe]
const BOGEN = R * Math.PI / 2, LUECKE = [147.1, 159.1], ENDE = 46 + 20 + 38 + 36 + 3 * BOGEN;
const HOEHE = [[0, TOR], [46, 36.5], [81, 34], [101, 32.5], [135, 31], [LUECKE[0], 31], [LUECKE[1], 28.2], [208, 26.5], [229, 26], [ENDE, 29.6]];
function lage(s) {
  const y = (() => { for (let i = 1; i < HOEHE.length; i++) if (s <= HOEHE[i][0]) { const [a, p] = HOEHE[i - 1], [b, q] = HOEHE[i]; return p + (q - p) * (s - a) / (b - a); } return HOEHE.at(-1)[1]; })();
  if (s < 46) return V(108, y, -72 - s); s -= 46;
  if (s < BOGEN) { const w = s / R; return V(130 - Math.cos(w) * R, y, -118 - Math.sin(w) * R); } s -= BOGEN;
  if (s < 20) return V(130 + s, y, -140); s -= 20;
  if (s < BOGEN) { const w = s / R; return V(150 + Math.sin(w) * R, y, -162 + Math.cos(w) * R); } s -= BOGEN;
  if (s < 38) return V(172, y, -162 - s); s -= 38;
  if (s < BOGEN) { const w = s / R; return V(150 + Math.cos(w) * R, y, -200 - Math.sin(w) * R); } s -= BOGEN;
  return V(150 - s, y, -222);
}
const RAD = { p: V(84, 50, -202), gier: -Math.PI / 4 };

export function klammBauen({ gruppe, welt, lichter, anker, laufwaende, schienen, sammel, sterne, winde, stroeme }) {
  const H = new Bauwerke({ saat: 977, lichter }), B = H.bau, M = H.M;
  const { fest, haus, steg, laufwandX, laufwandZ, ausleger, mast, schiene, gold, stern, aufwind, stube } = bauplatz({ gruppe, welt, H, anker, laufwaende, schienen, sammel, sterne, winde });
  const signal = toon('orange', { leucht: 0.95, lampen: false }), windlicht = glut(FARBEN.wind.rand, 0.95);

  // ================= Bahn: Boden aus Platten, Brüstung, Bänder aus Patina, Leitlichter =================
  const n = Math.round(ENDE), P = Array.from({ length: n + 1 }, (_, i) => lage(i / n * ENDE)), s = i => i / n * ENDE;
  const quer = P.map((_, i) => { const d = V(0, 0, 0).subVectors(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]); return V(-d.z, 0, d.x).normalize(); });
  const q = (i, o, h) => [P[i].x + quer[i].x * o, P[i].y + h, P[i].z + quer[i].z * o], pos = [];
  // Fläche so herum, dass sie nach (nx, ny, nz) zeigt; koerper = zählt auch für die Physik
  const zeigt = (stoff, p, nn, ton, koerper = false) => {
    const a = p[0], b = p[1], c = p[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const k = (u[1] * v[2] - u[2] * v[1]) * nn[0] + (u[2] * v[0] - u[0] * v[2]) * nn[1] + (u[0] * v[1] - u[1] * v[0]) * nn[2], e = k < 0 ? [...p].reverse() : p;
    if (stoff) B.flaeche(stoff, e, ton); if (koerper) pos.push(...e[0], ...e[1], ...e[2], ...e[0], ...e[2], ...e[3]);
  };
  const luecke = i => s(i) >= LUECKE[0] - 0.01 && s(i + 1) <= LUECKE[1] + 0.99;
  for (let i = 0; i < n; i++) {
    if (luecke(i)) continue;
    const band = i % 9 === 4, qn = quer[i];
    zeigt(band ? M.metall : M.stein, [q(i, -HALB, 0), q(i, HALB, 0), q(i + 1, HALB, 0), q(i + 1, -HALB, 0)], [0, 1, 0], band ? [0.6, 0.6, 0.6] : [0.52, 0.52, 0.55], true);
    zeigt(M.stein3, [q(i, -5.1, -1.3), q(i, 5.1, -1.3), q(i + 1, 5.1, -1.3), q(i + 1, -5.1, -1.3)], [0, -1, 0], [0.42, 0.42, 0.42]);
    for (const v of [-1, 1]) {
      const a = v * HALB, b = v * 5.1, nx = [qn.x * v, 0, qn.z * v];
      zeigt(M.stein2, [q(i, a, 0), q(i + 1, a, 0), q(i + 1, a, 0.9), q(i, a, 0.9)], [-nx[0], 0, -nx[2]], [0.54, 0.54, 0.54], true);
      zeigt(M.stein2, [q(i, a, 0.9), q(i + 1, a, 0.9), q(i + 1, b, 0.9), q(i, b, 0.9)], [0, 1, 0], [0.74, 0.74, 0.74], true);
      zeigt(M.stein2, [q(i, b, -1.3), q(i + 1, b, -1.3), q(i + 1, b, 0.9), q(i, b, 0.9)], nx, [0.5, 0.5, 0.5], true);
      // Leitlicht: Striche auf der Innenseite, die beim Fahren zum Takt werden
      if (i % 6 < 3) zeigt(windlicht, [q(i, a * 0.996, 0.6), q(i + 1, a * 0.996, 0.6), q(i + 1, a * 0.996, 0.72), q(i, a * 0.996, 0.72)], [-nx[0], 0, -nx[2]], [0.5, 0.5, 0.5]);
    }
  }
  { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); festesNetz(welt, g, true); }
  // Lippen an der Lücke und am Ende der Rampe: orange Kante heißt „hier springen“
  for (const i of [P.findIndex((_, i) => s(i) > LUECKE[0]) - 1, P.findIndex((_, i) => s(i) >= LUECKE[1]), n]) {
    const [a, , c] = q(i, 0, 0), dreh = Math.atan2(-quer[i].z, quer[i].x), y = P[i].y; B.kiste(signal, a, c, HALB * 2, 0.5, y - 0.3, y + 0.015, { dreh, ohne: '', fase: 0 });
  }
  // Pfeiler unter der Bahn
  for (let i = 6; i < n; i += 13) if (!luecke(i) && !luecke(i + 1) && !luecke(i - 2)) { const [x, y, z] = q(i, 0, -1.3), dreh = Math.atan2(-quer[i].z, quer[i].x); B.kiste(M.stein3, x, z, 5.4, 2.2, -28, y, { dreh, ton: [0.46, 0.45, 0.46], fase: 0.2 }); B.kiste(M.stein3, x, z, 8.2, 2.8, y - 1.1, y, { dreh, ton: [0.54, 0.52, 0.53], ohne: '', fase: 0.14 }); }
  // Portale über der Bahn: Eisenrahmen mit Lampe im Wechsel mit Steinbögen, an denen man vorbeifliegt
  const portal = (m, stein) => {
    const i = Math.round(m / ENDE * n), [x, y, z] = q(i, 0, 0), dreh = Math.atan2(-quer[i].z, quer[i].x), mat = new T.Matrix4().makeRotationY(dreh).setPosition(x, y, z);
    if (stein) { B.bogen(M.stein, mat.clone().setPosition(x, y - 0.5, z), 11.6, 11.2, 1.5, 9.5, 4.6, { ton: [0.55, 0.53, 0.53], teile: 12 }); lichter.schein(V(x, y + 9.4, z), 1.6, PALETTE.lampe[1], 0.7); B.kiste(M.glut, x, z, 0.3, 0.3, y + 8.6, y + 9.1, { ohne: '', fase: 0.05 }); return; }
    const w = (o, h) => V(...q(i, o, h));
    for (const v of [-1, 1]) { B.balken(M.eisen, w(v * 4.95, 0.8), w(v * 4.95, 8.6), 0.3, 0.3, { fase: 0.05 }); B.balken(M.eisen, w(v * 4.95, 6.6), w(v * 3.0, 8.5), 0.16); }
    B.balken(M.eisen, w(-5.2, 8.6), w(5.2, 8.6), 0.34, 0.42, { fase: 0.05 }); B.balken(M.eisen, w(-4.9, 9.7), w(4.9, 9.7), 0.18); for (let k = -4; k <= 4; k += 2) B.balken(M.eisen, w(k, 8.6), w(k + 1, 9.7), 0.1);
    for (const v of [-1, 1]) { const [lx, ly, lz] = q(i, v * 4.0, 7.6); B.balken(M.eisen, V(lx, ly + 0.9, lz), V(lx, ly, lz), 0.05); B.rund(M.metall, lx, lz, 0.34, 0.12, ly - 0.05, ly + 0.3, { seiten: 8 }); B.kiste(M.glut, lx, lz, 0.26, 0.26, ly - 0.35, ly - 0.05, { ohne: '', fase: 0.04 }); lichter.laterne(V(lx, ly - 0.3, lz), 8.5, 1.3); }
  };
  for (const [m, st] of [[10, 0], [28, 0], [44, 1], [63, 0], [80, 1], [97, 0], [118, 1], [134, 0], [166, 0], [184, 1], [207, 0], [225, 0], [240, 1]]) portal(m, st);
  // Der Strom: dieselbe Linie, danach frei durch das Auge des Rads bis über die Radterrasse
  const frei = new T.CatmullRomCurve3([P[n - 14], P[n - 7], P[n], V(107, 33.4, -221.4), V(99, 39, -216.6), V(91, 45.6, -209.4), RAD.p.clone(), V(77, 51.6, -195), V(69.5, 49, -187.5), V(62, 43.4, -180), V(56, 38.6, -174)], false, 'centripetal');
  const flug = frei.getSpacedPoints(Math.round(frei.getLength())).filter(p => p.x < P[n].x - 0.4), bahn = [V(108, TOR, -69.5), V(108, TOR, -70.5), ...P.slice(0, n + 1), ...flug];
  const ganz = bahn.reduce((l, p, i) => i ? l + p.distanceTo(bahn[i - 1]) : 0, 0), uFrei = (ganz - (flug.length)) / ganz;
  stroeme.push(new Strom(bahn, { breite: 5, hoehe: 6.5, luft: u => u > uFrei - 0.004 ? 1 : 0, tempo: u => 36 - 21 * Math.max(0, Math.min(1, (u - 1 + 26 / ganz) / (22 / ganz))) }));

  // ================= Tor (Süden): Terrasse mit zwei Wächtern und dem großen Bogen =================
  haus(108, -64.5, 24, 15, TOR, { stein: 'stein', bogen: true, fensterAb: 5.4, fw: 1.6, fh: 2.8, abstand: 4, lisenen: true });
  for (const v of [-1, 1]) {
    const x = 108 + v * 7.2; fest(x, -70.6, 2.8, 2.8, TOR, TOR + 12); B.kiste(M.stein, x, -70.6, 2.8, 2.8, TOR, TOR + 11.4, { ton: [0.57, 0.55, 0.55], fase: 0.12 }); B.kiste(M.stein, x, -70.6, 3.3, 3.3, TOR, TOR + 0.8, { ton: HELL, fase: 0.1 }); B.kiste(M.stein, x, -70.6, 3.3, 3.3, TOR + 11.2, TOR + 12, { ton: HELL, ohne: '', fase: 0.12 });
    H.dach(x, -70.6, 2.9, 2.9, TOR + 12, 'haube', M.schiefer, { hoehe: 4.6 }); H.fahne(x, TOR + 10.4, -69.2, 0, 1, { w: 1.5, h: 5.6, stoff: 'schiefer' }); H.laterne(x - v * 1.4, TOR + 5.2, -70.6, { nx: -v, r: 9 });
  }
  B.bogen(M.stein, new T.Matrix4().setPosition(108, TOR + 4.6, -70.6), 11.6, 7.2, 1.7, 9.6, 0.4, { ton: [0.57, 0.55, 0.55], teile: 14 });
  B.kiste(M.stein, 108, -70.6, 12, 2.1, TOR + 11.6, TOR + 12.2, { ton: HELL, ohne: '', fase: 0.1 });
  for (const [x, z] of [[97.2, -58.2], [118.8, -58.2]]) H.laterne(x, TOR, z, { h: 3 }); H.kuebel(117.6, -66, TOR, { b: 3.4, t: 0.9, dreh: Math.PI / 2 }); H.kuebel(98.4, -67.6, TOR, { b: 2.6, t: 0.9, dreh: Math.PI / 2 });
  H.lichterkette(V(97.2, TOR + 3, -58.2), V(118.8, TOR + 3, -58.2), 1.1);
  // Herüber vom Glockenhof: Schiene von C im Osten und ein Steg vom hohen Garten-Dach
  schiene([V(52, 35.3, -3), V(64, 37.6, -8.5), V(76, 39.8, -24), V(87.4, 41.2, -42), V(98, 41.5, -57)], 44, { masten: [[67.2, 38.2, -11.6, -30], [87.8, 41.2, -42.8, -30]] });
  steg(V(82.6, 44, -51), V(96.4, TOR, -61), 2);
  gold(108, TOR + 1.4, -59); gold(95.3, 42.8, -53.2);

  // ================= Häuser: die Wände der Klamm =================
  const dachzeug = (x, z, b, t, y, art) => {
    const ex = b / 2 - 1.8, ez = t / 2 - 1.8; H.laterne(x + ex + 0.6, y, z - ez - 0.6, { h: 2.8, r: 9 });
    if (art === 'kamin') { fest(x - ex, z + ez, 2, 1.3, y, y + 2.8); H.kamin(x - ex, z + ez, y, { b: 2, t: 1.3, h: 2.8, toepfe: 3, rauch: true }); }
    if (art === 'tank') { fest(x - ex, z + ez, 2.1, 2.1, y, y + 4.6); H.tank(x - ex, z + ez, y, { r: 1.4, h: 2.5, bein: 1.9 }); }
    if (art === 'licht') { fest(x - ex + 0.6, z + ez, 3.6, 2.6, y, y + 1); H.oberlicht(x - ex + 0.6, z + ez, y, 3.3, 2.3); }
    if (art === 'garten') for (const u of [-1, 1]) H.kuebel(x + u * b * 0.24, z + t / 2 - 0.8, y, { b: b * 0.3, t: 0.9 });
  };
  // [x, z, Breite, Tiefe, Höhe, Stein, Bogenfenster, Dachzeug, freie Seite für den Wandlauf]
  for (const [x, z, b, t, y, st, bo, auf, wand] of [
    [97.4, -86, 10.8, 16, 54, 'stein3', true, 'kamin'], [96.4, -110, 12.8, 22, 62, 'stein2', false, 'licht', [1, 0]],
    [119.2, -83, 12, 18, 48, 'stein2', true, 'garten'], [119.2, -105, 12, 18, 58, 'stein', false, 'tank'],
    [134, -152.2, 18, 14, 60, 'stein3', true, 'garten', [0, -1]], [146, -127, 14, 15.6, 52, 'stein2', true, 'licht'], [134, -169, 18, 14, 63, 'stein', false, 'kamin', [0, 1]],
    [159.5, -186, 14.6, 18, 56, 'stein', true, 'tank'], [184, -186, 13.6, 24, 50, 'stein3', false, 'garten', [-1, 0]],
    [134, -209, 26, 15.6, 54, 'stein2', true, 'licht', [0, -1]], [146, -235, 22, 15.6, 68, 'stein3', false, 'kamin', [0, 1]], [121, -234.2, 16, 14, 46, 'stein', true, 'garten'], [155, -205, 11.6, 11.6, 40, 'stein', true, 'garten'],
  ]) { haus(x, z, b, t, y, { stein: st, bogen: bo, fensterAb: 5.2, frei: wand ? [wand] : [] }); dachzeug(x, z, b, t, y, auf); }
  // hohe Ecktürme mit Helm
  for (const [x, z, b, y, st, d] of [[103.3, -144.7, 14, 70, 'stein', 'spitz'], [176.9, -135.1, 14, 66, 'stein2', 'haube'], [184, -158, 13.6, 74, 'stein', 'spitz'], [176.9, -226.9, 14, 64, 'stein2', 'haube']]) haus(x, z, b, b === 13.6 ? 20 : b, y, { stein: st, dach: d, dachStoff: 'schiefer', fensterAb: 5, bogen: true, hoehe: d === 'spitz' ? 20 : 13 });
  // Wendelturm in der ersten Kurve: rund, mit offener Laterne
  const rundturm = (x, z, r, y, ton) => {
    festeSaeule(welt, V(x, (SOCKEL + y) / 2, z), (y - SOCKEL) / 2, r); B.anker = [x, z]; const A = vieleck(16, r);
    B.turm(M.stein2, x, z, A, [[1.04, -28], [1, 20], [1, y - 2.2], [1.05, y - 1.8]], { ton, deckel: false }); B.turm(M.stein2, x, z, A, [[1.05, y - 1.8], [1.07, y - 1.4], [1.07, y]], { ton: HELL });
    for (const yy of [30, 44, 58]) if (yy < y - 6) B.turm(M.stein2, x, z, A, [[1, yy], [1.03, yy + 0.1], [1.03, yy + 0.6], [1, yy + 0.7]], { ton: HELL, deckel: false });
    for (let yy = y - 5; yy > 4; yy -= 6.2) for (let k = 0; k < 16; k += 4) { const w = (k + (Math.round(yy) % 2 ? 2 : 0)) / 16 * Math.PI * 2, rr = r * Math.cos(Math.PI / 16); H.fenster(x + Math.sin(w) * rr, yy, z + Math.cos(w) * rr, Math.sin(w), Math.cos(w), 1.2, 2.3, { art: 'bogen', stoff: M.stein2 }); }
    B.anker = null;
  };
  rundturm(131, -117, 8.4, 66, [0.52, 0.5, 0.52]); rundturm(151.8, -166.5, 6.6, 58, [0.5, 0.5, 0.53]);
  { const x = 131, z = -117, y = 66;   // offene Laterne oben: acht Pfosten, Haube
    for (let i = 0; i < 8; i++) { const w = (i + 0.5) / 8 * Math.PI * 2, px = x + Math.sin(w) * 4.2, pz = z + Math.cos(w) * 4.2; festeSaeule(welt, V(px, y + 2.5, pz), 2.5, 0.25); B.rund(M.stein, px, pz, 0.34, 0.28, y, y + 5, { seiten: 8, ton: HELL }); }
    festeSaeule(welt, V(x, y + 5.4, z), 0.4, 4.8); B.turm(M.schiefer, x, z, vieleck(16, 5.3), [[0.95, y + 5], [1, y + 5.3], [1, y + 5.8], [0.8, y + 7.6], [0.42, y + 10], [0.12, y + 14], [0.01, y + 19]], { ton: [0.52, 0.52, 0.52], deckel: false, grat: 0.14 }); H.knauf(x, y + 19, z, 0.3);
    lichter.laterne(V(x, y + 3.6, z), 10, 2.4); B.kiste(M.glut, x, z, 0.5, 0.5, y + 3.2, y + 4, { ohne: '', fase: 0.08 }); B.balken(M.eisen, V(x, y + 5, z), V(x, y + 4, z), 0.07); stern(x, y + 1.5, z, 'Der Wendelturm', 'schwalbe'); }

  // ================= Wandläufe, Anker, Stege: die zweite Ebene =================
  laufwandX(102.8, -99, -121, 37.6, 60, 1); laufwandX(177.2, -174, -198, 30.4, 48, -1); laufwandZ(-216.8, 121, 147, 27.6, 52, -1); laufwandZ(-227.2, 135, 157, 27.6, 60, 1);
  for (const [von, a] of [[[102.8, 53, -88], [107, 52, -88]], [[113.2, 57, -106], [109, 56, -106]], [[110.4, 62, -139.6], [115.4, 58, -134.6]], [[139, 50.4, -134.8], [139, 53, -139]], [[170, 60, -139.4], [166.4, 57, -146]], [[177.2, 60, -166], [172.4, 56, -167]], [[166.8, 54.4, -190], [171, 53, -191]], [[170, 58, -221], [164.6, 54, -215]], [[140, 60, -227.2], [140, 54, -222.6]], [[121, 45.6, -227.2], [121, 50, -223]]]) ausleger(V(...von), V(...a));
  steg(V(102.8, 62, -110), V(113.2, 58, -108), 1.8); steg(V(143, 60, -153), V(146.6, 58, -161.6), 1.6); steg(V(155.4, 58, -171), V(157, 56, -177.2), 1.6); steg(V(157, 56, -194.8), V(147, 54, -205), 1.6);
  for (const [p, r, d] of [[[102.8, 47, -82], [113.2, 45, -78], 0.9], [[102.8, 50, -116], [113.2, 48, -112], 0.9], [[134, 46, -145.2], [142, 45, -134.8], 0.9], [[166.8, 44, -180], [177.2, 43, -178], 0.8], [[142, 42, -216.8], [140, 43, -227.2], 0.9], [[126, 41, -216.8], [124, 41, -227.2], 0.9]]) H.lichterkette(V(...p), V(...r), d);
  for (const [x, y, z, nx, nz] of [[102.8, 50, -81, 1, 0], [113.2, 45, -86, -1, 0], [113.2, 53, -102, -1, 0], [129, 54, -145.2, 0, 1], [139, 54, -145.2, 0, 1], [166.8, 51, -183, 1, 0], [151, 58, -227.2, 0, 1], [118, 41.6, -227.2, 0, 1]]) H.fahne(x, y, z, nx, nz, { stoff: 'schiefer' });

  // Seitennische mit Aufwind: aus der Klamm aufs Dach
  fest(99.6, -96.5, 6.4, 4.8, SOCKEL, 37.2); B.kiste(M.stein3, 99.6, -96.5, 6.4, 4.8, -28, 37.2, { ton: [0.5, 0.49, 0.5], fase: 0.08 }); aufwind(98.8, -96.5, 37.2, 66, 1.7); H.laterne(101.6, 37.2, -94.8, { h: 2.4, r: 8 });
  gold(98.8, 52, -96.5);

  // Unter der Lücke: ein Werkboden mit Sternlicht, der Aufwind hebt einen zurück auf die Bahn
  { const x = 172, z = -180, y = 17; fest(x, z, 9.6, 11, y - 0.5, y); B.kiste(M.holz, x, z, 9.6, 11, y - 0.25, y, { ton: [0.54, 0.52, 0.52], ohne: '', fase: 0.05 }); for (const a of [-1, 1]) { B.balken(M.eisen, V(x + a * 4.2, y - 0.4, z - 5.5), V(x + a * 4.2, y - 0.4, z + 5.5), 0.3); B.balken(M.eisen, V(x + a * 4.2, y - 0.4, z), V(x + a * 5.4, y - 6, z), 0.2); }
    aufwind(x, z - 2.6, y, 34, 1.7); stern(x, y + 1.5, z + 3.6, 'Unter dem Sprung', 'schwalbe'); H.laterne(x - 4, y, z + 4.8, { h: 2.4, r: 8 }); H.laterne(x + 4, y, z - 4.8, { h: 2.4, r: 8 }); }

  // Die enge Gasse: 3 m zwischen zwei Häusern, zwei Lauf-Wände gegenüber, Aufwind am offenen Ende
  { const y = 36, z = -160.6; fest(134, z, 18, 2.8, y - 0.5, y); B.kiste(M.stein3, 134, z, 18, 2.8, y - 0.5, y, { ton: [0.52, 0.5, 0.5], ohne: '', fase: 0.05 });
    laufwandZ(-159.2, 125, 143, y + 2, 58, -1); laufwandZ(-162, 125, 143, y + 8, 61, 1); aufwind(127, z, y, 65, 1.25); stern(140.6, y + 1.5, z, 'Die enge Gasse', 'schwalbe'); H.laterne(142.2, y + 3.6, -159.2, { nz: -1, r: 7 }); gold(134, 49, z); }

  // ================= Windrad mit seinen Pfeilern, Radterrasse =================
  const rad = windradBauen(gruppe, M, RAD), pf = [[103.4, -182.6], [64.6, -221.4]];
  for (const [x, z] of pf) haus(x, z, 9, 9, 58, { stein: 'stein', bogen: true, fensterAb: 6, abstand: 3.4, lisenen: false });
  stube(pf[1][0] - 0.6, pf[1][1] - 0.6, 5, 5, 58, 3.2, 1, 0, { stoff: M.stein3, dach: 'haube', dachStoff: 'schiefer', hoehe: 4.4 }); stern(pf[1][0] - 0.8, 59.4, pf[1][1] - 0.6, 'Der Windwärter', 'schwalbe');
  H.antenne(pf[0][0] + 2.6, pf[0][1] - 2.6, 58, 8); H.laterne(pf[0][0] - 3.4, 58, pf[0][1] + 3.4, { h: 2.8 }); gold(pf[0][0], 59.4, pf[0][1]);
  haus(48, -166, 24, 18, 35, { stein: 'stein3', bogen: true, fensterAb: 5.4, fw: 1.6, fh: 2.6, abstand: 4 });
  for (const [x, z] of [[37.4, -174], [58.8, -158.2], [37.4, -158.2]]) H.laterne(x, 35, z, { h: 3 }); H.kuebel(48, -158, 35, { b: 5, t: 0.9 }); H.lichterkette(V(37.4, 38, -158.2), V(58.8, 38, -158.2), 1.1);
  mast(45, -205, 72); ausleger(V(45, 72, -205), V(53, 66, -204)); ausleger(V(45, 72, -205), V(45.5, 65, -195));
  // weiter in den Windhafen, oder hinauf und über die Dachschiene zurück zum Tor
  schiene([V(39, 36.2, -165), V(31, 35.9, -165), V(24, 34.5, -163.6), V(17, 32.2, -160.4), V(10.5, 31.2, -159)], 28, { masten: [[25.6, 34.8, -164, -30]] });
  aufwind(56.4, -161.4, 35, 63, 1.8);
  // hoch am Rad vorbei zum Pfeiler des Windwärters; die Wand seiner Stube fängt einen auf
  schiene([V(54.6, 62.6, -166), V(50.6, 61.4, -178), V(50, 60.4, -194), V(51.2, 60, -210), V(55, 59.9, -219.4), V(60.4, 59.9, -222)], 54, { masten: [[50, 60.2, -195, -30]] });
  schiene([V(60.6, 62.4, -157.4), V(66, 59.6, -148), V(74, 54.6, -130), V(81, 49.4, -108), V(84, 45.4, -89), V(87, 43, -75), V(92.4, 41.9, -66), V(100, 41.3, -63.8)], 66, { masten: [[70, 57.2, -139.3, -30], [82.5, 47.9, -100.6, -30]] });
  gold(48, 36.4, -166); gold(35.4, 37.4, -165); gold(56.4, 50, -161.4); gold(74, 56, -130); gold(88.6, 43.9, -71.8);

  // ================= Gold auf der Bahn: im Rhythmus, mal Mitte, mal Rand; auf den Wänden; in der Luft =================
  const auf = (m, o, h = 1.4) => gold(...q(Math.round(m / ENDE * n), o, h));
  auf(22, 0); auf(37, 2.6); auf(56, 2.8); auf(72, -2.8); auf(91, 0); auf(108, -2.8); auf(126, 2.8); auf(153, 0, 2.6); auf(174, 0); auf(194, 2.8); auf(218, -2.6); auf(238, 0);
  gold(103.6, 41.4, -110); gold(176.4, 34.2, -188); gold(146, 33.4, -226.3);
  gold(99, 40, -216.6); gold(RAD.p.x, RAD.p.y + 0.9, RAD.p.z); gold(69.5, 50, -187.5);
  for (const [x, z, y] of [[97.4, -86, 54], [96.4, -112, 62], [119.2, -83, 48], [119.2, -107, 58], [146, -127, 52], [134, -169, 63], [159.5, -186, 56], [184, -186, 50], [134, -209, 54], [121, -234, 46], [146, -235, 68], [155, -205, 40]]) gold(x, y + 1.4, z);

  // ================= Unterstadt und Himmel =================
  for (const [x, z, b, t, y, d] of [[86, -124, 9, 10, 8, 'walm'], [118, -122, 8, 8, 12, 'spitz'], [122, -190, 11, 10, 6, 'walm'], [90, -172, 10, 9, 3, 'haube'], [140, -188, 10, 9, 9, 'walm'], [72, -166, 9, 9, 5, 'spitz'], [198, -204, 11, 10, 9, 'walm'], [196, -140, 10, 11, 6, 'haube'], [160, -114, 10, 9, 8, 'walm'], [98, -240, 10, 10, 7, 'walm'], [84, -78, 8, 9, 6, 'spitz']]) H.haus(x, z, b, t, y, { unten: -26, schlicht: true, lisenen: false, fensterAb: 3.6, reihe: 3.8, dach: d, dachStoff: 'schiefer', hoehe: Math.min(b, t) * 0.6, rand: false });
  rauchBauen(gruppe, H.rauch);
  return { netze: H.fertig(gruppe), zeichen: rad, bild: dt => rad.bild(dt) };
}
