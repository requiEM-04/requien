// Stadtviertel „Glockenhof“ (v0.10): Turm-Stadt bei Nacht nach dem Stil-Blatt. Dächer über einem Wolkenmeer, der Glockenturm als
// Wahrzeichen in der Mitte, ringsum Häuser mit eigenem Gesicht, darunter die Unterstadt mit ihren Lichtern.
// Maße aus den echten Tempo-Werten: Sprung mit Anlauf etwa 9 m weit, Doppelsprung etwa 4,3 m hoch, Haken bis 34 m,
// Wandlauf 1,4 s (etwa 12 m). Gold = Sammelsachen, Orange = alles, was die Bewegung nutzt.
// Bild (bauwerke.js) und feste Formen (hier: fest()) sind getrennt: Gesimse, Rahmen und Dachränder sind nur Bild.
// Gibt dieselbe Form zurück wie das Testgelände, dazu die Sammel-Punkte und die Höhe, unter der man zurückgesetzt wird.
import * as T from 'drei';
import { ankerFeld } from './strecke.js?v=v0.16';
import { PALETTE } from './farben.js?v=v0.16';
import { MOND, WELT, toon } from './stoffe.js?v=v0.16';
import { vieleck, Feinheiten } from './baukasten.js?v=v0.16';
import { bauplatz, SOCKEL } from './bauplatz.js?v=v0.16';
import { hafenBauen, HAFEN } from './windhafen.js?v=v0.16';
import { klammBauen, KLAMM } from './klamm.js?v=v0.16';
import { windeBauen } from './wind.js?v=v0.16';
import { stroemeBauen } from './strom.js?v=v0.16';
import { HANDY } from './geraet.js?v=v0.16';
import { Bauwerke } from './bauwerke.js?v=v0.16';
import { Lichter } from './lichter.js?v=v0.16';
import { himmelBauen, wolkenmeerBauen } from './himmel.js?v=v0.16';
import { rauchBauen, himmelsLaternen } from './dampf.js?v=v0.16';
import { glockeBauen } from './glocke.js?v=v0.16';
import { STADTLICHT } from './stadtlicht.js?v=v0.16';
import { uhrBauen } from './uhr.js?v=v0.16';

export const START = new T.Vector3(0, 30.05, 6);
export const START_BLICK = 0;   // Blick nach -z, zum Glockenturm
export const NAME = 'Glockenhof', UNTER = 'Weck die Stadt: finde die goldenen Splitter';
export const TIEFE = 9;          // darunter (Wolkenmeer): zurück zum letzten sicheren Punkt
export const STAUB = PALETTE.wolke[0];

const V = (x, y, z) => new T.Vector3(x, y, z);

export function gelaendeBauen(szene, welt, { grafik } = {}) {
  const gruppe = new T.Group(); szene.add(gruppe);
  const lichter = new Lichter(), H = new Bauwerke({ saat: 11, lichter }), B = H.bau, M = H.M, rnd = H.rnd;
  const anker = [], laufwaende = [], schienen = [], sammel = [], sterne = [], winde = [], tuecher = [], plattformen = [], stroeme = [];

  const { fest, haus, kasten, steg, laufwandX, laufwandZ, ausleger, mast, schiene, gold, stern, aufwind, stube } = bauplatz({ gruppe, welt, H, anker, laufwaende, schienen, sammel, sterne, winde });

  // ================= Mitte: Start-Dach S =================
  haus(0, 0, 24, 24, 30, { stein: 'stein', ton: [0.52, 0.5, 0.5], bogen: true, fensterAb: 5.2, fw: 1.35, fh: 2.4, abstand: 3.3, lisenen: true });
  // Treppenhaus mit Tür und Oberlicht
  fest(-7, 5, 5, 4, 30, 33.2);
  H.haus(-7, 5, 5, 4, 33.2, { unten: 30, stein: 'stein3', schlicht: true, fensterAb: 40, lisenen: false, rand: true });
  B.kiste(M.holz, -4.46, 5.2, 0.12, 1.25, 30, 32.15, { fase: 0.03, ohne: '' }); B.kiste(M.stein, -4.44, 5.2, 0.2, 1.7, 32.15, 32.4, { ohne: '' });
  for (const s of [-1, 1]) B.kiste(M.stein, -4.44, 5.2 + s * 0.74, 0.18, 0.2, 30, 32.15, { ohne: '' });
  H.laterne(-4.5, 32.5, 6.7, { nx: 1, r: 9 });
  H.fenster(-7, 31.7, 7.0, 0, 1, 1.2, 1.3, { an: true, stoff: M.stein3 });
  // Lüfter-Kasten
  fest(6, 7, 2.4, 2.4, 30, 31.2); H.luefter(6, 7, 30, { b: 2.4, t: 2.4, h: 1.2 });
  // Plätze unter Lichterketten: vier Pfosten an den Rändern, Kübel an der Westseite
  for (const [x, z] of [[-11.2, -11.2], [-11.2, 0], [-11.2, 11.2], [11.2, 2.6], [11.2, 11.2]]) { B.rund(M.eisen, x, z, 0.2, 0.13, 30, 30.5, { seiten: 8 }); B.rund(M.eisen, x, z, 0.07, 0.05, 30.4, 36, { seiten: 6 }); H.knauf(x, 36, z, 0.08); }
  H.lichterkette(V(-11.2, 36, -11.2), V(-11.2, 36, 0), 0.9); H.lichterkette(V(-11.2, 36, 0), V(-11.2, 36, 11.2), 0.9);
  H.lichterkette(V(-11.2, 36, 11.2), V(11.2, 36, 11.2), 1.1); H.lichterkette(V(11.2, 36, 11.2), V(11.2, 36, 2.6), 0.6);
  for (const z of [-8.5, -5.6, -2.7]) H.kuebel(-11, z, 30, { b: 2.2, t: 0.8, dreh: Math.PI / 2 });
  H.kuebel(-9.6, 8.4, 30, { b: 1.8, t: 0.8 });
  H.laterne(-10.4, 30, -10.6, { h: 3.0, r: 9 }); H.laterne(10.9, 30, 10.4, { h: 3.0, r: 9 });
  gold(6, 32.6, 7);                                                          // 1: auf dem Kasten
  gold(-7, 35.4, 5);                                                         // 2: auf dem Treppenhaus (Doppelsprung)

  // ================= Glockenturm G: Deck auf 62, offene Glockenstube, Spitze bis 100 =================
  const GZ = -66;
  haus(0, GZ, 18, 18, 62, { stein: 'stein', ton: [0.55, 0.53, 0.52], bogen: true, fensterAb: 27, fw: 1.7, fh: 3.4, abstand: 4.4, reihe: 6.4, lisenen: false });
  // kräftige Eckpfeiler und zwei Gurtgesimse gliedern den Schaft
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const [y0, y1, w] of [[-30, 38, 2.2], [38, 56.5, 1.7]]) B.kiste(M.stein, sx * 8.6, GZ + sz * 8.6, w, w, y0, y1, { ton: [0.57, 0.55, 0.54], fase: 0.12, ohne: '-y' });
  for (const y of [38, 56.6]) B.kiste(M.stein, 0, GZ, 18.36, 18.36, y - 0.35, y + 0.35, { ton: [0.6, 0.58, 0.57], fase: 0.1, ohne: '' });
  // Zifferblätter auf drei Seiten
  uhrBauen(gruppe, B, M, lichter, V(0, 47.6, GZ + 9), 0, 1, 4.6); uhrBauen(gruppe, B, M, lichter, V(9, 48.4, GZ), 1, 0, 4.0); uhrBauen(gruppe, B, M, lichter, V(-9, 47.6, GZ), -1, 0, 4.0);
  // Glockenstube: Pfeiler (fest), vier Bögen, Decke
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { fest(sx * 5, GZ + sz * 5, 1.8, 1.8, 62, 72); B.kiste(M.stein, sx * 5, GZ + sz * 5, 1.8, 1.8, 62, 72, { ton: [0.57, 0.55, 0.54], fase: 0.12 }); B.kiste(M.stein, sx * 5, GZ + sz * 5, 2.1, 2.1, 62, 62.5, { fase: 0.08 }); B.kiste(M.stein, sx * 5, GZ + sz * 5, 2.06, 2.06, 66.6, 67, { fase: 0.06, ohne: '' }); }
  for (const [dx, dz, w] of [[0, 5, 0], [0, -5, Math.PI], [5, 0, Math.PI / 2], [-5, 0, -Math.PI / 2]]) B.bogen(M.stein, new T.Matrix4().makeRotationY(w).setPosition(dx, 62, GZ + dz), 9.4, 10, 1.1, 8.2, 5.2, { ton: [0.55, 0.53, 0.52], teile: 12 });
  fest(0, GZ, 12, 12, 72, 73.4);
  B.kiste(M.stein, 0, GZ, 11.6, 11.6, 72, 72.6, { ton: [0.57, 0.55, 0.54], ohne: '', fase: 0.1 }); B.kiste(M.stein, 0, GZ, 12.1, 12.1, 72.6, 73.4, { ton: [0.6, 0.58, 0.57], ohne: '', fase: 0.14 });
  // Glocke mit Joch und Klöppel, darunter warmes Licht: von weitem die hellste Stelle der Stadt
  const glocke = glockeBauen(gruppe, M, { x: 0, z: GZ });
  lichter.laterne(V(0, 64.2, GZ), 15, 3.4); lichter.schein(V(0, 67, GZ), 11, PALETTE.lampe[1], 0.32);
  // Spitze: Trommel mit leuchtenden Fenstern, Rippenhelm in Patina, Wetterfahne
  { const acht = vieleck(8, 1), o = { ton: [0.57, 0.55, 0.54] };
    fest(0, GZ, 6.4, 6.4, 73.4, 77.4);
    B.turm(M.stein, 0, GZ, acht, [[4.3, 73.4], [4.3, 73.9], [3.9, 74.0], [3.9, 77.0]], o); B.turm(M.stein, 0, GZ, acht, [[4.35, 76.9], [4.5, 77.1], [4.5, 77.5]], { ton: [0.62, 0.6, 0.58] });
    for (let i = 0; i < 8; i++) { const w = i / 8 * Math.PI * 2, r = 3.9 * Math.cos(Math.PI / 8); H.fenster(Math.sin(w) * r, 75.4, GZ + Math.cos(w) * r, Math.sin(w), Math.cos(w), 1.0, 2.2, { art: 'bogen', an: true, stoff: M.stein }); }
    B.turm(M.metall, 0, GZ, acht, [[4.75, 77.5], [4.6, 77.8], [3.3, 81.5], [2.15, 88], [0.9, 96], [0.12, 101]], { ton: [0.52, 0.52, 0.5], grat: 0.26, deckel: false });
    for (const y of [81.5, 88]) { const f = y < 84 ? 3.42 : 2.27; B.turm(M.metall, 0, GZ, acht, [[f, y - 0.25], [f, y + 0.25]], { ton: [0.62, 0.62, 0.58] }); }
    for (let i = 0; i < 4; i++) { const w = i / 4 * Math.PI * 2 + Math.PI / 8; const x = Math.sin(w) * 3.55, z = GZ + Math.cos(w) * 3.55; B.turm(M.metall, x, z, vieleck(4, 0.75, i * 0.5), [[1, 79.6], [0.1, 82.6]], { ton: [0.56, 0.56, 0.54] }); }
    H.knauf(0, 101, GZ, 0.42); B.balken(M.metall, V(-1.4, 104.2, GZ), V(1.6, 104.2, GZ), 0.09); B.flaeche(toon('metall', { ton: true, beidseitig: true }), [[0.5, 103.8, GZ], [2.2, 104.2, GZ], [0.5, 105.0, GZ]]); }
  // Kisten am Deckrand: drei Stufen zur Stuben-Decke
  for (const [z, y] of [[6, 65], [1.5, 68], [-3, 71]]) { kasten(7.5, GZ + z, 2.4, 3, 62, y, M.stein3); B.kiste(M.metall, 7.5, GZ + z, 2.52, 3.12, y - 0.22, y - 0.02, { ohne: '', fase: 0.05 }); }
  H.laterne(-7.9, 62, GZ + 7.9, { h: 2.8, r: 9 }); H.laterne(-7.9, 62, GZ - 7.9, { h: 2.8, r: 9 });
  gold(0, 63.6, GZ + 3.4);                                                   // 3: in der Glockenstube
  gold(0, 74.8, GZ - 5.4);                                                   // 4: auf der Stuben-Decke, ganz oben

  // Gerüst am Glockenturm: Bohlen-Plattformen im Uhrzeigersinn, je 3 m höher (Doppelsprung reicht), von A aus erreichbar.
  // Orange Kante = hier geht es weiter
  const geruest = [[10.6, -50, 34], [12.6, -58, 37], [12.6, -66, 40], [12.6, -74, 43], [10.6, -82, 46], [2, -84.6, 49], [-6, -84.6, 52], [-12.6, -78, 55], [-12.6, -70, 58], [-11, -61, 61]];
  const signal = toon('orange', { leucht: 0.95, lampen: false });
  geruest.forEach(([x, z, y], k) => {
    const lang = Math.abs(x) > 10, b = lang ? 3.2 : 5, t = lang ? 5 : 3.2;
    fest(x, z, b, t, y - 0.4, y);
    const n = Math.round((lang ? t : b) / 0.4);
    for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * (lang ? t : b); B.kiste(M.holz, x + (lang ? 0 : u), z + (lang ? u : 0), lang ? b : 0.36, lang ? 0.36 : t, y - 0.14, y, { ton: H.tonwert(0.16), fase: 0.03, ohne: '' }); }
    for (const s of [-1, 1]) { if (lang) B.kiste(M.eisen, x + s * (b / 2 - 0.25), z, 0.2, t, y - 0.4, y - 0.14, { ohne: '' }); else B.kiste(M.eisen, x, z + s * (t / 2 - 0.25), b, 0.2, y - 0.4, y - 0.14, { ohne: '' }); }
    // Kante in Signalorange ringsum, dünn
    for (const s of [-1, 1]) { B.kiste(signal, x + s * (b / 2 + 0.02), z, 0.06, t, y - 0.2, y - 0.02, { ohne: '', fase: 0 }); B.kiste(signal, x, z + s * (t / 2 + 0.02), b, 0.06, y - 0.2, y - 0.02, { ohne: '', fase: 0 }); }
    // Streben zum Turmschaft
    const sx = Math.max(-8.6, Math.min(8.6, x)), sz = Math.max(GZ - 8.6, Math.min(GZ + 8.6, z));
    const dx = sx - x, dz = sz - z, l = Math.hypot(dx, dz) || 1, qx = -dz / l * 1.2, qz = dx / l * 1.2;
    for (const s of [-1, 1]) { const a = V(x + qx * s, y - 0.3, z + qz * s), w = V(sx + qx * s * 0.8, y - 0.3, sz + qz * s * 0.8); B.balken(M.eisen, a, w, 0.16); B.balken(M.eisen, a.clone().addScaledVector(V(dx, 0, dz), -0.0), V(w.x, y - 2.6 - l * 0.35, w.z), 0.13); }
    if (k % 3 === 1) H.laterne(x + Math.sign(x) * (b / 2 - 0.2), y, z + (lang ? t / 2 - 0.3 : 0), { h: 2.2, r: 7 });
  });
  steg(V(-11, 61, -59.6), V(-8.6, 62, -59.6), 2.4);                           // Brücke vom letzten Gerüst aufs Deck
  gold(12.6, 44.5, -74);                                                     // 5: Gerüst halbe Höhe
  gold(-12.6, 59.6, -70);                                                    // 6: Gerüst oben

  // ================= Nord: Wandlauf über die Lücke zu A =================
  // W1: hoher schmaler Turm östlich der Lücke, Westseite ist Lauf-Wand von S (z -12) bis A (z -24)
  haus(15.4, -18, 6, 20, 46, { stein: 'stein2', dach: 'walm', dachStoff: 'dach', hoehe: 5, frei: [[-1, 0]], fensterAb: 5, abstand: 3 });
  laufwandX(12.4, -9, -27, 28.5, 44, -1);
  haus(3, -32, 18.8, 20, 30, { stein: 'stein3', bogen: false, fensterAb: 5, fw: 1.3, fh: 2.1, lisenen: false });   // A
  gold(11, 33.5, -17);                                                       // 7: mitten im Wandlauf
  gold(-4, 31.4, -38);                                                       // 8: auf A
  kasten(8, -37, 3, 3, 30, 31.5, M.holz); kasten(10, -40.5, 3, 2.5, 30, 33, M.stein3);
  fest(-4.9, -25.5, 1.8, 1.2, 30, 32.6); H.kamin(-4.9, -25.5, 30, { b: 1.8, t: 1.2, h: 2.6, toepfe: 3, rauch: true });
  H.kuebel(-5.8, -31, 30, { b: 2.6, t: 0.8, dreh: Math.PI / 2 }); H.laterne(-5.6, 30, -34.2, { h: 2.8, r: 9 }); H.laterne(11.6, 30, -33.5, { h: 2.8, r: 9 });
  ausleger(V(12.4, 42, -18), V(6, 42, -18));                                 // für alle, die lieber schwingen

  // ================= West: Steg zu B, Schwung über die Schlucht zu D =================
  haus(-30, -6, 14, 16, 27, { stein: 'stein3', bogen: true, fensterAb: 5 });   // B
  steg(V(-12, 30, -2), V(-23, 27, -4), 1.8);
  fest(-34.4, 0.2, 2, 2, 27, 31.6); H.tank(-34.4, 0.2, 27, { r: 1.35, h: 2.3, bein: 2.1 });
  H.laterne(-23.6, 27, -1.4, { h: 2.8, r: 9 }); H.kuebel(-31, 1.3, 27, { b: 3.0, t: 0.8 }); H.antenne(-24.4, -12.8, 27, 6);
  gold(-17.5, 30, -3);                                                       // 9: über dem Steg (Sprung)
  gold(-34, 28.4, -11);                                                      // 10: auf B
  haus(-63.7, -10, 16.6, 16, 31, { stein: 'stein2', bogen: false, fensterAb: 5.4 });   // D
  mast(-47, 2, 40); ausleger(V(-47, 40, 2), V(-47, 40, -8));
  gold(-47, 33, -8);                                                         // 11: im Schwung unter dem Anker
  gold(-68, 32.4, -14);                                                      // 12: auf D
  haus(-53.4, 4, 4, 14, 44, { stein: 'stein', dach: 'walm', dachStoff: 'metall', hoehe: 4.6, frei: [[-1, 0]], fensterAb: 5, abstand: 2.6, schlicht: true });   // W2
  laufwandX(-55.4, -2, 10, 29.5, 42, -1);
  haus(-62, 15, 14, 12, 31, { stein: 'stein3', bogen: true, fensterAb: 5.2 });   // H
  gold(-55.9, 33.5, 4);                                                      // 13: am Wandlauf entlang W2
  kasten(-58, -4, 3, 3, 31, 33.5, M.holz);
  gold(-58, 35, -4);                                                         // 23 (Reihenfolge bleibt: Speicher): auf der Kiste auf D
  fest(-70.2, -5, 1.4, 2.2, 31, 33.8); H.kamin(-70.2, -5, 31, { b: 1.4, t: 2.2, h: 2.8, toepfe: 3, rauch: true }); H.laterne(-71.2, 31, -17.2, { h: 2.8 });
  H.laterne(-67.6, 31, 19.6, { h: 2.8 }); H.kuebel(-62, 20.2, 31, { b: 4, t: 0.8 });

  // ================= Ost: Kamin-Hüpfer zu C, Schiene zurück =================
  for (const [x, z, y] of [[17, 6, 30.5], [22.5, 9, 31.5], [28, 6, 32.5], [33.5, 9, 33.5]]) {
    fest(x, z, 2.6, 2.6, SOCKEL, y); const ton = H.tonwert(0.08);
    B.anker = [x, z]; B.kiste(M.stein3, x, z, 2.3, 2.3, -30, y - 0.9, { ton, fase: 0.16 });
    for (const [a, b] of [[0.9, 2.5], [0.55, 2.76], [0.3, 2.6]]) B.kiste(M.stein3, x, z, b, b, y - a, y - a + (a === 0.3 ? 0.3 : 0.36), { ton: ton.map(v => v * (a === 0.55 ? 1.15 : 1.05)), ohne: '', fase: 0.08 });
    for (let yy = y - 6; yy > 0; yy -= 7) B.kiste(M.stein3, x, z, 2.52, 2.52, yy, yy + 0.4, { ton: ton.map(v => v * 1.1), ohne: '', fase: 0.08 });
    B.kiste(M.glut, x, z, 0.9, 0.9, y - 0.02, y + 0.012, { fase: 0 }); B.anker = null;
    lichter.schein(V(x, y + 0.3, z), 2.0, PALETTE.lampe[1], 0.4);
  }
  gold(28, 34.2, 6);                                                         // 14: auf dem dritten Kamin
  haus(46, 10, 14, 30, 34, { stein: 'stein2', bogen: true, fensterAb: 5.2 });  // C: lang genug für den Schwung vom Schienen-Ende
  gold(50, 35.4, 10);                                                        // 15: auf C
  fest(51, 21.6, 2.2, 1.2, 34, 36.8); H.kamin(51, 21.6, 34, { b: 2.2, t: 1.2, h: 2.8, toepfe: 3, rauch: true }); H.laterne(40, 34, 23.8, { h: 2.8 }); H.laterne(52.2, 34, -3.6, { h: 2.8 }); H.kuebel(52, 3, 34, { b: 3, t: 0.8, dreh: Math.PI / 2 });
  haus(44, -40, 16, 16, 26, { stein: 'stein', bogen: false, fensterAb: 5 });  // E
  fest(38, -46, 2, 2, 26, 30.4); H.tank(38, -46, 26, { r: 1.35, h: 2.3, bein: 1.9 }); H.laterne(50.8, 26, -33.2, { h: 2.8 }); H.luefter(49.4, -46, 26, { b: 1.8, t: 1.5, h: 1.0 }); fest(49.4, -46, 1.8, 1.5, 26, 27);
  gold(44, 27.4, -44);                                                       // 16: auf E
  schiene([V(8.4, 63, -62), V(20, 56, -56), V(34, 46, -48), V(40, 36, -36), V(44, 33, -22), V(46, 35.4, -10)], 60, { masten: [[30, 48.9, -50.6, -30], [44.1, 32.6, -23.6, -30]] });
  gold(34, 47.2, -48);                                                       // 17: an der langen Schiene
  gold(44, 34.3, -22);                                                       // 18: am Ende der Schiene

  // ================= Süd (hinter S): Wand-Gasse über die Lücke, Anker-Kette zu K, Schiene zurück =================
  haus(-10, 22, 12, 12, 28, { stein: 'stein2', bogen: false, fensterAb: 5 }); haus(10, 22, 12, 12, 28, { stein: 'stein', bogen: true, fensterAb: 5 });
  for (const s of [-1, 1]) {
    fest(s * 4.4, 22, 0.8, 12, 28, 34.5); B.kiste(M.stein3, s * 4.4, 22, 0.8, 12, 27.9, 34.2, { ton: [0.5, 0.49, 0.5], fase: 0.06 }); B.kiste(M.stein3, s * 4.42, 22, 0.94, 12.2, 34.2, 34.5, { ton: [0.58, 0.56, 0.57], ohne: '', fase: 0.07 });
    for (const z of [17.4, 22, 26.6]) { B.kiste(M.stein3, s * 5.1, z, 0.7, 0.7, 28, 32.4, { ton: [0.54, 0.52, 0.53], fase: 0.06 }); }
  }
  laufwandX(-4, 16, 28, 26.5, 34.5, 1); laufwandX(4, 16, 28, 26.5, 34.5, -1);
  H.laterne(-14.8, 28, 17, { h: 2.6 }); H.laterne(14.8, 28, 27, { h: 2.6 }); H.kuebel(-12, 27.2, 28, { b: 4, t: 0.8 });
  fest(13.6, 18.4, 1.3, 1.3, 28, 30.4); H.kamin(13.6, 18.4, 28, { b: 1.3, t: 1.3, h: 2.4, toepfe: 1, rauch: true });
  gold(-3.3, 31.5, 21);                                                      // 19: in der Gasse an der Wand
  haus(0, 36, 10, 8, 27, { stein: 'stein3', bogen: true, fensterAb: 5 });      // P: Landedach hinter der Gasse
  haus(0, 93, 18, 34, 28, { stein: 'stein', bogen: true, fensterAb: 5.2, fw: 1.4, fh: 2.4 });   // K
  H.oberlicht(4.4, 99, 28, 3.4, 5.4); fest(4.4, 99, 3.7, 5.7, 28, 29.1); H.laterne(-8, 28, 77.2, { h: 2.8 }); H.laterne(8, 28, 77.2, { h: 2.8 }); fest(-6.6, 107, 1.8, 1.3, 28, 30.8); H.kamin(-6.6, 107, 28, { b: 1.8, t: 1.3, h: 2.8, toepfe: 3, rauch: true });
  mast(-7, 52, 44); mast(7, 66, 46);
  ausleger(V(-7, 44, 52), V(-2, 44, 52)); ausleger(V(7, 46, 66), V(2, 46, 66));
  gold(0, 31, 59);                                                           // 20: zwischen den Ankern
  gold(0, 29.4, 92);                                                         // 21: auf K
  schiene([V(-8, 29.2, 78), V(-22, 29, 66), V(-30, 28.6, 52), V(-30, 28, 40)], 40, { masten: [[-21.6, 29.0, 66.2, -30], [-30.1, 28.5, 50, -30]] });
  haus(-30, 30, 10, 12, 26, { stein: 'stein2', bogen: false, fensterAb: 5 });
  gold(-30, 27.4, 30);                                                       // 22: am Ende der Süd-Schiene
  gold(-47, 41.5, 2);                                                        // 24: auf dem Mast über der Schlucht

  // ================= Äußerer Ring (v0.10): begehbare Dächer rundum, von überall am Seil erreichbar =================
  // [x, z, Breite, Tiefe, Dachhöhe, Optionen, Aufbau]
  const ring = [
    [-34, -40, 16, 14, 33, { stein: 'stein', bogen: true }, 'garten'], [-27, -65, 12, 14, 41, { stein: 'stein2', bogen: false }, 'tank'],
    [-54, -60, 14, 18, 30, { stein: 'stein3', bogen: true }, 'kamin'], [-80, -36, 15, 15, 38, { stein: 'stein', bogen: false }, 'licht'],
    [-40, -92, 18, 15, 36, { stein: 'stein2', bogen: true }, 'garten'], [5, -110, 20, 16, 39, { stein: 'stein3', bogen: false }, 'licht'],
    [33, -92, 14, 16, 44, { stein: 'stein', bogen: true }, 'tank'], [58, -72, 16, 16, 35, { stein: 'stein2', bogen: false }, 'kamin'],
    [76, -48, 14, 17, 44, { stein: 'stein3', bogen: true }, 'garten'], [76, -14, 14, 16, 31, { stein: 'stein', bogen: true }, 'kamin'],
    [78, 20, 15, 20, 41, { stein: 'stein3', bogen: false }, 'licht'], [68, 52, 16, 14, 32, { stein: 'stein2', bogen: true }, 'garten'],
    [36, 50, 14, 14, 29, { stein: 'stein3', bogen: false }, 'tank'], [32, 80, 15, 18, 37, { stein: 'stein', bogen: true }, 'kamin'],
    [58, 86, 16, 16, 43, { stein: 'stein2', bogen: false }, 'licht'], [-56, 50, 16, 16, 33, { stein: 'stein', bogen: false }, 'licht'],
    [-50, 82, 16, 15, 39, { stein: 'stein3', bogen: true }, 'garten'], [-84, 12, 14, 18, 36, { stein: 'stein2', bogen: true }, 'tank'],
    [-82, 44, 15, 14, 29, { stein: 'stein3', bogen: true }, 'kamin'],
  ];
  for (const [x, z, b, t, y, o, auf] of ring) {
    haus(x, z, b, t, y, { fensterAb: 5.2, ...o });
    const ex = b / 2 - 1.8, ez = t / 2 - 1.8, s = x * z > 0 ? 1 : -1;
    H.laterne(x + ex + 0.7, y, z - ez * s - 0.7 * s, { h: 2.8, r: 9 });
    if (auf === 'kamin') { fest(x - ex, z + ez * s, 2.0, 1.3, y, y + 2.8); H.kamin(x - ex, z + ez * s, y, { b: 2, t: 1.3, h: 2.8, toepfe: 3, rauch: true }); H.kuebel(x + 1, z + (t / 2 - 0.8) * s, y, { b: 3.4, t: 0.8 }); }
    if (auf === 'tank') { fest(x - ex, z + ez * s, 2.1, 2.1, y, y + 4.6); H.tank(x - ex, z + ez * s, y, { r: 1.4, h: 2.5, bein: 1.9 }); fest(x + ex * 0.4, z + ez * s, 1.9, 1.5, y, y + 1.1); H.luefter(x + ex * 0.4, z + ez * s, y, { b: 1.9, t: 1.5 }); }
    if (auf === 'licht') { fest(x - ex + 0.6, z + ez * s, 3.6, 2.6, y, y + 1.0); H.oberlicht(x - ex + 0.6, z + ez * s, y, 3.3, 2.3); H.antenne(x + ex, z + ez * s, y, 7); }
    if (auf === 'garten') { for (const u of [-1, 0, 1]) H.kuebel(x + u * (b * 0.28), z + (t / 2 - 0.8) * s, y, { b: b * 0.24, t: 0.9 }); H.kuebel(x - b / 2 + 0.8, z, y, { b: t * 0.34, t: 0.9, dreh: Math.PI / 2 }); }
    gold(x, y + 1.4, z);
  }
  // Hohe Nadeln zwischen den Dächern: tragen die Anker und geben dem Viertel Höhe
  const nadel = (x, z, b, top, o) => haus(x, z, b, b, top, { dach: 'spitz', fensterAb: 5, abstand: 2.8, ...o });
  nadel(-21, -46, 6, 52, { stein: 'stein2', dachStoff: 'schiefer' }); nadel(28, -22, 6.4, 50, { stein: 'stein', dachStoff: 'dach', dach: 'haube' });
  nadel(-46, -26, 6, 55, { stein: 'stein3', dachStoff: 'schiefer' }); nadel(-42, 16, 6.4, 50, { stein: 'stein2', dachStoff: 'dach', dach: 'haube' });
  nadel(24, 36, 6, 52, { stein: 'stein3', dachStoff: 'schiefer' }); nadel(60, -18, 6, 54, { stein: 'stein2', dachStoff: 'metall', dach: 'haube' });
  nadel(62, 32, 6.4, 57, { stein: 'stein', dachStoff: 'dach' }); nadel(-66, -78, 7, 60, { stein: 'stein', dachStoff: 'dach', dach: 'haube' });
  nadel(18, 62, 5.6, 50, { stein: 'stein2', dachStoff: 'dach' }); nadel(-28, 92, 6.6, 57, { stein: 'stein3', dachStoff: 'metall', dach: 'haube' });
  nadel(-70, 32, 6, 52, { stein: 'stein', dachStoff: 'schiefer' }); nadel(46, -98, 6.6, 64, { stein: 'stein3', dachStoff: 'schiefer' });
  nadel(-14, -104, 6.4, 62, { stein: 'stein', dachStoff: 'dach' });
  // Anker im äußeren Ring: alle 20 bis 28 m einer, damit man ohne Bodenkontakt eine ganze Runde schwingen kann
  for (const [von, a] of [
    [[-21, 48, -43], [-20, 47, -31]], [[-21, 49, -49], [-20, 48, -58]], [[28, 47, -19], [28, 46, -9]], [[31.2, 47, -22], [38, 46, -26]],
    [[-46, 50, -29], [-46, 49, -41]], [[-49, 51, -26], [-60, 50, -28]], [[-42, 46, 19.2], [-42, 45, 31]], [[-45.2, 46, 16], [-54, 45, 23]],
    [[24, 48, 33], [25, 47, 24]], [[24, 48, 39], [30, 47, 47]], [[60, 50, -21], [60, 49, -32]], [[60, 50, -15], [62, 49, -3]],
    [[62, 52, 35.2], [58, 51, 45]], [[62, 52, 28.8], [60, 51, 19]], [[-66, 55, -74.5], [-68, 54, -62]], [[-62.5, 55, -78], [-52, 54, -80]],
    [[18, 46, 64.8], [20, 45, 76]], [[-28, 52, 88.7], [-28, 51, 78]], [[-31.3, 52, 92], [-42, 51, 95]], [[-70, 47, 29], [-72, 46, 20]], [[-67, 47, 32], [-58, 46, 36]],
    [[46, 58, -94.7], [48, 57, -84]], [[42.7, 58, -98], [30, 57, -104]], [[-14, 57, -100.8], [-18, 56, -88]], [[-17.2, 57, -104], [-28, 56, -108]],
  ]) ausleger(V(...von), V(...a));
  // Zwei weite Schienen: vom hohen Dach im Südosten zu C und vom Norden nach Westen
  schiene([V(55, 44.2, 79), V(52, 43, 66), V(50, 40.4, 52), V(47, 37, 38), V(46, 35.2, 25.5)], 44, { masten: [[50.3, 40.6, 53, -30]] });
  schiene([V(-3, 40.2, -110), V(-20, 41, -112), V(-46, 39.6, -106), V(-66, 37, -92), V(-72, 34, -72), V(-63, 31.4, -62)], 64, { masten: [[-33, 40.4, -110.2, -30], [-72.4, 33.6, -72, -30]] });
  gold(-60, 39.6, -98.5); gold(50, 42, 52); gold(-46, 45, -41); gold(60, 45, -32); gold(-42, 41, 31); gold(20, 41, 76); gold(-68, 50, -62);

  // ================= Verstecke (v0.12): vier Sternlichter abseits der Wege, jedes mit einem Weg zurück =================
  // Hängegerüst unter der Westkante des Start-Dachs, nur beim Blick hinunter zu sehen; der Aufwind trägt wieder hinauf
  const geruestBoden = (x, z, b, t, y) => { fest(x, z, b, t, y - 0.4, y); B.kiste(M.holz, x, z, b, t, y - 0.2, y, { ton: [0.54, 0.52, 0.52], ohne: '', fase: 0.04 }); for (const s of [-1, 1]) B.kiste(M.eisen, x + s * (b / 2 - 0.2), z, 0.2, t, y - 0.42, y - 0.2, { ohne: '' }); };
  geruestBoden(-14.2, 7, 4, 9, 19); for (const z of [3, 11]) for (const x of [-15.8, -12.5]) B.balken(M.eisen, V(x, 19, z), V(-12.1, 29.4, z), 0.07);
  aufwind(-14.2, 9, 19, 36, 1.6); stern(-14.2, 20.4, 4, 'Das Hängegerüst'); H.laterne(-15.8, 19, 3, { h: 2.2, r: 7 });
  // Sims unter dem großen Zifferblatt
  fest(0, GZ + 9.9, 9, 1.9, 41.4, 42); B.kiste(M.stein, 0, GZ + 9.9, 9, 1.9, 41.4, 42, { ton: [0.62, 0.6, 0.58], ohne: '', fase: 0.1 }); for (const x of [-3.4, 0, 3.4]) B.kiste(M.stein, x, GZ + 9.5, 0.7, 1.1, 40.2, 41.4, { ton: [0.56, 0.54, 0.53], ohne: '', fase: 0.1 });
  stern(-3.4, 43.4, GZ + 10, 'Der Sims unter der Uhr');
  // Taubenschlag im Westen und Sternwarte im Südosten: Stuben, deren Tür man vom Zentrum aus nicht sieht
  stube(-82.6, -38.6, 4.6, 4.6, 38, 3, -1, 0, { dach: 'spitz', dachStoff: 'dach', hoehe: 3.4 }); stern(-82.4, 39.3, -38.6, 'Der Taubenschlag');
  stube(63, 86, 5, 5, 43, 3.2, 0, 1, { stoff: M.stein2, dach: 'haube', dachStoff: 'metall', hoehe: 4 }); stern(63, 44.3, 85.8, 'Die Sternwarte');

  // ================= Windhafen: das zweite Viertel im Norden =================
  const stadtFunde = sammel.length;
  const stadtNetze = [], hafen = hafenBauen({ gruppe, welt, lichter, anker, laufwaende, schienen, sammel, sterne, winde, tuecher, plattformen });

  // ================= Sturmklamm: das dritte Viertel im Nordosten =================
  const hafenFunde = sammel.length, klamm = klammBauen({ gruppe, welt, lichter, anker, laufwaende, schienen, sammel, sterne, winde, stroeme });

  // ================= Unterstadt: Dächer, die gerade aus den Wolken ragen (nur Bild), Brücken, Lichterketten =================
  const belegt = [[0, 0, 26, 26], [0, GZ, 28, 40], [15.4, -18, 8, 22], [3, -32, 20, 22], [-30, -6, 16, 18], [-63.7, -10, 18, 18], [-53.4, 4, 6, 16], [-62, 15, 16, 14], [46, 10, 16, 32], [44, -40, 18, 18], [0, 22, 34, 14], [0, 36, 12, 10], [0, 93, 20, 36], [-30, 30, 12, 14], [25, 7, 22, 8], [-47, 2, 4, 4], [-7, 52, 4, 4], [7, 66, 4, 4],
    ...ring.map(r => [r[0], r[1], r[2] + 2, r[3] + 2]), ...[[-21, -46], [28, -22], [-46, -26], [-42, 16], [24, 36], [60, -18], [62, 32], [-66, -78], [18, 62], [-28, 92], [-70, 32], [46, -98], [-14, -104]].map(p => [...p, 8, 8])];
  const frei = (x, z, b, t) => belegt.every(([a, c, w, d]) => Math.abs(x - a) > (b + w) / 2 + 0.6 || Math.abs(z - c) > (t + d) / 2 + 0.6);
  for (let i = 0, k = 0; i < 900 && k < 64; i++) {
    const w = rnd() * Math.PI * 2, r = 14 + Math.sqrt(rnd()) * 108, x = Math.cos(w) * r, z = Math.sin(w) * r - 8, b = 8 + rnd() * 6, t = 8 + rnd() * 6, y = -3 + rnd() * 11;
    if (!frei(x, z, b, t)) continue;
    belegt.push([x, z, b, t]); k++;
    H.haus(x, z, b, t, y, { unten: -26, schlicht: true, lisenen: false, fensterAb: 3.6, reihe: 3.8, dach: ['walm', 'walm', 'spitz', 'haube'][Math.floor(rnd() * 4)], dachStoff: ['dach', 'schiefer', 'dach', 'metall'][Math.floor(rnd() * 4)], hoehe: Math.min(b, t) * (0.5 + rnd() * 0.3), rand: false });
    if (rnd() < 0.4) H.laterne(x + b / 2 + 0.05, y - 2, z, { nx: 1, r: 10 });
  }
  for (const [p, q, y, w] of [[[-12, -6], [-23, -6], 14, 3], [[0, -42], [0, -57], 13, 3.4], [[12, 6], [39, 8], 9, 3.4], [[-30, -14], [-30, -33], 12, 3], [[-37, -6], [-55.4, -9], 8, 3.4], [[-10, 28], [-25, 29], 10, 3], [[46, -5], [44, -32], 11, 3], [[52, -40], [69, -46], 14, 3], [[5, 40], [2, 76], 6, 3.6], [[-62, 21], [-57, 42], 13, 3], [[10, -66], [36, -46], 7, 3], [[46, 25], [40, 43], 12, 3]]) H.bruecke(V(p[0], 0, p[1]), V(q[0], 0, q[1]), y, w);
  for (const [p, q, d] of [[[-12, 25, 8], [-15, 25, 16.2], 0.6], [[12, 25.5, 9], [13, 25, 16.2], 0.6], [[-12, 24, -9], [-23, 23, -11], 1.4], [[4, 25, 16], [-4, 25, 16.5], 0.8], [[-5, 23, 33], [-16, 24, 27], 1.4], [[5, 23, 34], [16, 24, 27], 1.4], [[39, 28, 2], [28, 27, 5], 1.4], [[-37, 23, -2], [-45, 24, 2], 0.9], [[-6.4, 26, -40], [-18, 30, -46], 1.0], [[12.4, 24, -40], [36, 22, -42], 3]]) H.lichterkette(V(...p), V(...q), d);
  for (const [x, y, z, nx, nz, s] of [[-12, 27, -7.4, -1, 0, 'dach'], [4.5, 27.5, 12, 0, 1, 'dach'], [-4.5, 27.5, 12, 0, 1, 'dach'], [-6.4, 27, -30, -1, 0, 'schiefer'], [39, 31, 10, -1, 0, 'dach'], [-37, 24.5, -9, -1, 0, 'schiefer'], [-26, 30, -40, 1, 0, 'dach'], [36, 23, -37, -1, 0, 'schiefer'], [0, 25.5, 76, 0, -1, 'dach'], [-5, 25.5, 76, 0, -1, 'dach'], [5, 25.5, 76, 0, -1, 'dach']]) H.fahne(x, y, z, nx, nz, { stoff: s });
  for (const [p, q, d] of [[[12, 28, -20], [12.4, 40, -26], 0.8], [[-21, 40, -43], [-6.4, 31, -36], 1.6], [[28, 44, -18], [18.4, 42, -16], 1.4], [[-42, 44, 12.8], [-37, 27.5, -3], 1.2], [[24, 44, 33], [16, 28.5, 24], 1.6]]) H.kabel(V(...p), V(...q), d);

  // ================= Himmel, Wolken, ferne Stadt, Licht =================
  // Ferne Türme überall außer dort, wo Windhafen und Sturmklamm liegen und wo man zu ihm hinübersieht
  H.ferne(gruppe, { innen: 128, mitte: 330, aussen: 1050, frei: (x, z) => !(x > -160 && x < 50 && z < -96 && z > -308) && !(x > 40 && x < 222 && z < -44 && z > -268) });
  ankerFeld(gruppe, anker, { lichter });
  stadtNetze.push(...H.fertig(gruppe), ...hafen.netze, ...klamm.netze); windeBauen(gruppe, winde); stroemeBauen(gruppe, stroeme);
  const feinheiten = new Feinheiten(stadtNetze);
  lichter.bauen(gruppe);
  rauchBauen(gruppe, H.rauch);
  himmelsLaternen(gruppe);
  // Finale: Laternen steigen überall zwischen den Häusern auf, sobald alle drei Viertel wach sind
  const fest3 = himmelsLaternen(gruppe, { zahl: 260, innen: 8, aussen: 185, mitte: [26, -117], rundum: true, gross: 3, tempo: 2.2 });
  fest3.visible = false; let festZiel = 0;
  const finale = sofort => { fest3.visible = true; festZiel = 1; if (sofort) fest3.userData.kraft.value = 1; else glocke.laeuten(20); };
  const kuppel = himmelBauen(szene); wolkenmeerBauen(szene);
  if (grafik) {
    grafik.nachtLicht(MOND, { mitte: V(26, 40, -117), feld: [206, 162], zahlen: WELT.lampenZahl });
    grafik.kamera.far = 1700; grafik.kamera.near = 0.08; grafik.kamera.updateProjectionMatrix();
  }

  // je Bild: Kuppel mitnehmen, Zeit weiterstellen, nächste Laternen wählen
  const bild = (dt, kamera, fuss) => { WELT.zeit.value += dt; kuppel.position.copy(kamera.position); lichter.bild(kamera, fuss); feinheiten.bild(kamera, HANDY ? 60 : 95); hafen.bild(dt); klamm.bild(dt); glocke.bild(dt); STADTLICHT.bild(dt); if (festZiel) { const k = fest3.userData.kraft; k.value += (festZiel - k.value) * Math.min(1, dt * 0.4); } };
  // Bezirke: Name, Zeile beim Betreten, welche Funde dazugehören (für Anzeige und Pause)
  const bezirke = [
    { name: NAME, unter: UNTER, in: p => p.z > HAFEN.ab && !KLAMM.in(p), ab: 0, bis: stadtFunde, start: { p: START, blick: START_BLICK }, zeichen: glocke, schlaeft: 'Die große Glocke schläft', erwacht: ['Die große Glocke läutet', 'Der Glockenhof ist wach'] },
    { name: HAFEN.name, unter: HAFEN.unter, in: p => p.z <= HAFEN.ab && !KLAMM.in(p), ab: stadtFunde, bis: hafenFunde, start: HAFEN.start, zeichen: hafen.feuer, schlaeft: 'Das Leuchtfeuer ist dunkel', erwacht: ['Das Leuchtfeuer brennt', 'Der Windhafen ist wach'] },
    { name: KLAMM.name, unter: KLAMM.unter, in: KLAMM.in, ab: hafenFunde, bis: sammel.length, start: KLAMM.start, zeichen: klamm.zeichen, schlaeft: 'Das Windrad steht fast still', erwacht: ['Das Windrad läuft', 'Die Sturmklamm ist wach'] },
  ];
  return { gruppe, plattformen, parkour: null, anker, laufwaende, schienen, sammel, sterne, winde, tuecher, stroeme, bezirke, bild, finale };
}
