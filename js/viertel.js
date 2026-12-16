// Erstes Stadtviertel „Glockenhof“ (v0.5): Turm-Stadt bei Nacht nach dem Stil-Blatt. Flache Dächer über einem Wolkenmeer,
// ein Glockenturm als Wahrzeichen in der Mitte, Wege aus Sprüngen, Lauf-Wänden, Ankern, Schienen und Stegen.
// Maße aus den echten Tempo-Werten: Sprung mit Anlauf etwa 9 m weit, Doppelsprung etwa 4,3 m hoch, Haken bis 34 m,
// Wandlauf 1,4 s (etwa 12 m). Gold = Sammelsachen, Orange = alles, was die Bewegung nutzt.
// Gibt dieselbe Form zurück wie das Testgelände, dazu die Sammel-Punkte und die Höhe, unter der man zurückgesetzt wird.
import * as T from 'drei';
import { festerQuader } from './physik.js?v=v0.9';
import { ankerBauen } from './haken.js?v=v0.9';
import { Laufwand, Schiene, kurve, schieneBauen, wandMarkieren } from './strecke.js?v=v0.9';
import { PALETTE } from './farben.js?v=v0.9';

export const START = new T.Vector3(0, 30.05, 6);
export const START_BLICK = 0;   // Blick nach -z, zum Glockenturm
export const NAME = 'Glockenhof';
export const NACHT = true;
export const TIEFE = 12;         // darunter (Wolkenmeer): zurück zum letzten sicheren Punkt
export const STAUB = PALETTE.wolke[0];
const SOCKEL = -70;              // Türme reichen bis unter das Wolkenmeer

// Toon mit drei harten Stufen (Stil-Blatt 2): Grundfarbe = Lichtstufe, die Stufen kommen aus dem Helligkeitsverhältnis
// der Palette (Mitte/Licht, Schatten/Licht). Matt, keine Glanzlichter.
const hell = h => { const c = new T.Color(h); return c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; };
const stufenKarten = new Map();
function stufen(rolle) {
  if (stufenKarten.has(rolle)) return stufenKarten.get(rolle);
  const [l, m, s] = PALETTE[rolle];
  const d = new Uint8Array([Math.round(255 * hell(s) / hell(l)), Math.round(255 * hell(m) / hell(l)), 255, 255]);
  const t = new T.DataTexture(new Uint8Array([d[0], d[0], d[0], 255, d[1], d[1], d[1], 255, 255, 255, 255, 255]), 3, 1);
  t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  stufenKarten.set(rolle, t);
  return t;
}
export function toon(rolle, { leucht = 0 } = {}) {
  const [l, , s] = PALETTE[rolle];
  return new T.MeshToonMaterial({ color: l, gradientMap: stufen(rolle), emissive: leucht ? s : '#000000', emissiveIntensity: leucht });
}

// Nachthimmel als Bild (Verlauf oben → Horizont → Wolkenmeer, Sterne, Mond) und Licht: Mond kühl von schräg oben,
// dunkelblaues Fülllicht, Dunst in der Himmelsfarbe für die Ferne
function nachtSetzen(grafik) {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const v = g.createLinearGradient(0, 0, 0, H);
  const [oben, mitte, horizont] = PALETTE.himmel, [t0, t1, t2] = PALETTE.tiefe;
  v.addColorStop(0, oben); v.addColorStop(0.3, oben); v.addColorStop(0.42, mitte); v.addColorStop(0.495, horizont);
  v.addColorStop(0.505, t0); v.addColorStop(0.56, t1); v.addColorStop(0.75, t2); v.addColorStop(1, t2);
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = PALETTE.stern;
  for (let i = 0; i < 1400; i++) {
    const y = Math.pow(rnd(), 1.4) * H * 0.46, x = rnd() * W, r = rnd() < 0.08 ? 2 : 1;
    g.globalAlpha = 0.35 + rnd() * 0.65 * (1 - y / (H * 0.5));
    g.fillRect(x, y, r, r);
  }
  g.globalAlpha = 1;
  // Mond (Kreis, hart) mit schmalem Hof in der Horizontfarbe, Richtung wie das Mondlicht
  const mx = W * 0.39, my = H * (0.5 - 30 / 180);
  g.fillStyle = horizont; g.globalAlpha = 0.6; g.beginPath(); g.arc(mx, my, 30, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 1; g.fillStyle = PALETTE.mond; g.beginPath(); g.arc(mx, my, 18, 0, Math.PI * 2); g.fill();
  const tex = new T.CanvasTexture(c);
  tex.mapping = T.EquirectangularReflectionMapping; tex.colorSpace = T.SRGBColorSpace;
  grafik.szene.background = tex;
  grafik.szene.fog = new T.Fog(PALETTE.tiefe[1], 80, 430);
  grafik.kamera.far = 1400; grafik.kamera.updateProjectionMatrix();
  grafik.r.toneMapping = T.NoToneMapping;
  grafik.himmel.color.set(PALETTE.fuell); grafik.himmel.groundColor.set(PALETTE.tiefe[2]); grafik.himmel.intensity = 1.1;
  grafik.sonne.color.set(PALETTE.mondlicht); grafik.sonne.intensity = 2.4;
  // Mondrichtung: etwa 30° hoch, aus derselben Richtung wie der Mond im Himmelsbild
  const az = (0.39 - 0.25) * Math.PI * 2;   // Bildspalte → Richtung (three: u = 0,5 + atan2(x, -z)/2π)
  grafik.sonnenRichtung = new T.Vector3(Math.sin(az) * Math.cos(Math.PI / 6), Math.sin(Math.PI / 6), -Math.cos(az) * Math.cos(Math.PI / 6)).normalize();
}

export function gelaendeBauen(szene, welt, { grafik } = {}) {
  if (grafik) nachtSetzen(grafik);
  const gruppe = new T.Group(); szene.add(gruppe);
  const M = { stein: toon('stein'), dach: toon('dach'), metall: toon('metall'), wolke: toon('wolke'), orange: toon('orange', { leucht: 0.5 }) };
  const anker = [], laufwaende = [], schienen = [], sammel = [];
  const fenster = [];   // [x, y, z, drehY, an]
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const netz = (geo, mat, schatten = true) => { const m = new T.Mesh(geo, mat); m.castShadow = schatten; m.receiveShadow = true; gruppe.add(m); return m; };
  // Kiste mit fester Form: Mitte x/z, Breite b (x), Tiefe t (z), von y0 bis y1
  const kiste = (x, z, b, t, y0, y1, mat = M.stein, { fest = true, schatten = true } = {}) => {
    const h = y1 - y0, m = netz(new T.BoxGeometry(b, h, t), mat, schatten);
    m.position.set(x, y0 + h / 2, z);
    if (fest) festerQuader(welt, m.position, { x: b / 2, y: h / 2, z: t / 2 });
    return m;
  };
  // Turm: Schaft bis zum Dach, Gesims-Band, Dachkante (Brüstung nur als niedriger Rand), Fensterreihen
  const turm = (x, z, b, t, top, { dach = 'flach', dachMat = M.dach, fensterAb = 8, rand = true } = {}) => {
    kiste(x, z, b, t, SOCKEL, top);
    kiste(x, z, b + 0.6, t + 0.6, top - 2.6, top - 1.8, M.stein, { schatten: false });   // Gesims (fest: man kann darauf stehen)
    if (rand) for (const [dx, dz, bb, tt] of [[0, -t / 2 + 0.2, b, 0.4], [0, t / 2 - 0.2, b, 0.4], [-b / 2 + 0.2, 0, 0.4, t], [b / 2 - 0.2, 0, 0.4, t]]) {
      kiste(x + dx, z + dz, bb, tt, top, top + 0.35, M.stein, { schatten: false });
    }
    if (dach === 'pyramide') {
      const g = new T.ConeGeometry(Math.min(b, t) * 0.68, Math.min(b, t) * 0.9, 4, 1); g.rotateY(Math.PI / 4);
      const m = netz(g, dachMat); m.position.set(x, top + Math.min(b, t) * 0.45, z);
    }
    for (let y = top - fensterAb; y > top - 70; y -= 5) {
      for (const [nx, nz, len] of [[1, 0, t], [-1, 0, t], [0, 1, b], [0, -1, b]]) {
        const n = Math.max(1, Math.floor(len / 3.6));
        for (let i = 0; i < n; i++) {
          const u = ((i + 0.5) / n - 0.5) * len * 0.86;
          fenster.push([x + (nx ? nx * (b / 2 + 0.03) : u), y, z + (nz ? nz * (t / 2 + 0.03) : u), Math.atan2(nx, nz), rnd() < 0.33]);
        }
      }
    }
  };
  // Steg (Brett) von p nach q, oben bündig, Breite br; als gedrehte Kiste mit fester Form
  const steg = (p, q, br = 1.6, mat = M.metall) => {
    const d = new T.Vector3().subVectors(q, p), l = d.length();
    const m = netz(new T.BoxGeometry(br, 0.35, l), mat);
    m.position.copy(p).add(q).multiplyScalar(0.5); m.position.y -= 0.175;
    m.lookAt(m.position.clone().add(d));
    m.updateMatrixWorld();
    festerQuader(welt, m.position, { x: br / 2, y: 0.175, z: l / 2 }, m.quaternion);
    return m;
  };
  // Lauf-Wand an einer Turmseite: Fläche x = fx (Läuferseite seite = ±1) von z0 bis z1, oder z = fz von x0 bis x1
  const laufwandX = (fx, z0, z1, y0, y1, seite) => {
    const w = new Laufwand({ x: fx, z: z0 }, { x: fx, z: z1 }, { x: seite, z: 0 }, y0, y1);
    wandMarkieren(gruppe, w); laufwaende.push(w); return w;
  };
  const laufwandZ = (fz, x0, x1, y0, y1, seite) => {
    const w = new Laufwand({ x: x0, z: fz }, { x: x1, z: fz }, { x: 0, z: seite }, y0, y1);
    wandMarkieren(gruppe, w); laufwaende.push(w); return w;
  };
  // Anker an einem Ausleger: Arm von einem Turmpunkt (fest) zum Ankerpunkt, Anker selbst schwebt am Armende
  const ausleger = (von, a) => {
    const d = new T.Vector3().subVectors(a, von), l = d.length();
    const arm = netz(new T.BoxGeometry(0.35, 0.35, l), M.metall);
    arm.position.copy(von).add(a).multiplyScalar(0.5); arm.lookAt(a);
    const p = a.clone(); ankerBauen(gruppe, p); anker.push(p); return p;
  };
  const schiene = (stuetzen, n = 40) => { const s = new Schiene(kurve(stuetzen, n)); schieneBauen(gruppe, s, { stuetzen: false }); schienen.push(s); return s; };
  const gold = (x, y, z) => sammel.push(new T.Vector3(x, y, z));
  const V = (x, y, z) => new T.Vector3(x, y, z);

  // ================= Mitte: Start-Dach S und Glockenturm G =================
  turm(0, 0, 24, 24, 30, { fensterAb: 6 });
  kiste(-7, 5, 5, 4, 30, 33.2);                                              // Aufbau mit Giebeldach (Treppenhaus)
  { const g = new T.CylinderGeometry(0.01, 3.2, 1.8, 4, 1); g.rotateY(Math.PI / 4); g.scale(1, 1, 0.75); const m = netz(g, M.dach); m.position.set(-7, 34.1, 5); }
  kiste(6, 7, 2.4, 2.4, 30, 31.2, M.metall);                                // Lüfter-Kasten
  gold(6, 32.6, 7);                                                          // 1: auf dem Kasten
  gold(-7, 35.4, 5);                                                         // 2: auf dem Treppenhaus (Doppelsprung)

  // G: Glockenturm, Wahrzeichen. Deck auf 62, darüber offene Glockenstube, Spitze bis 100
  const GZ = -66;
  turm(0, GZ, 18, 18, 62, { fensterAb: 10 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kiste(sx * 5, GZ + sz * 5, 1.8, 1.8, 62, 72);   // Pfeiler der Glockenstube
  kiste(0, GZ, 12, 12, 72, 73.4);                                            // Decke der Stube (man kann am Rand stehen)
  { const g = new T.ConeGeometry(6.5, 24, 4, 1); g.rotateY(Math.PI / 4); const m = netz(g, M.metall); m.position.set(0, 73.4 + 12, GZ); }
  { const g = new T.CylinderGeometry(2.0, 2.8, 3.2, 8, 1, true); const m = netz(g, M.metall); m.position.set(0, 67.6, GZ); }   // Glocke
  // Kisten am Deckrand: drei Stufen zur Stuben-Decke
  kiste(7.5, GZ + 6, 2.4, 3, 62, 65, M.metall); kiste(7.5, GZ + 1.5, 2.4, 3, 62, 68, M.metall); kiste(7.5, GZ - 3, 2.4, 3, 62, 71, M.metall);
  gold(0, 63.6, GZ + 3.4);                                                   // 3: in der Glockenstube
  gold(0, 74.8, GZ - 5.4);                                                   // 4: auf der Stuben-Decke, ganz oben

  // Gerüst am Glockenturm: Patina-Plattformen im Uhrzeigersinn, je 3 m höher (Doppelsprung reicht), von A aus erreichbar
  const geruest = [[10.6, -50, 34], [12.6, -58, 37], [12.6, -66, 40], [12.6, -74, 43], [10.6, -82, 46], [2, -84.6, 49], [-6, -84.6, 52], [-12.6, -78, 55], [-12.6, -70, 58], [-11, -61, 61]];
  for (const [x, z, y] of geruest) {
    kiste(x, z, Math.abs(x) > 10 ? 3.2 : 5, Math.abs(x) > 10 ? 5 : 3.2, y - 0.4, y, M.metall);
  }
  // Brücke vom letzten Gerüst aufs Deck
  steg(V(-11, 61, -59.6), V(-8.6, 62, -59.6), 2.4);
  gold(12.6, 44.5, -74);                                                     // 5: Gerüst halbe Höhe
  gold(-12.6, 59.6, -70);                                                    // 6: Gerüst oben

  // ================= Nord: Wandlauf über die Lücke zu A =================
  // W1: hoher schmaler Turm östlich der Lücke, Westseite ist Lauf-Wand von S (z -12) bis A (z -24)
  turm(15.4, -18, 6, 20, 46, { dach: 'pyramide', dachMat: M.dach });
  laufwandX(12.4, -9, -27, 28.5, 44, -1);
  // A: Dach auf 30, Lücke zu S 10 m (z -12 … -22)
  turm(3, -32, 18.8, 20, 30);
  gold(11, 33.5, -17);                                                       // 7: mitten im Wandlauf
  gold(-4, 31.4, -38);                                                       // 8: auf A
  // von A zum Gerüst: Treppe aus Kisten
  kiste(8, -37, 3, 3, 30, 31.5, M.metall); kiste(10, -40.5, 3, 2.5, 30, 33, M.metall);
  // Anker über der Lücke S → A für alle, die lieber schwingen (Ausleger von W1)
  ausleger(V(12.4, 42, -18), V(6, 42, -18));

  // ================= West: Steg zu B, Schwung über die Schlucht zu D =================
  turm(-30, -6, 14, 16, 27);
  steg(V(-12, 30, -2), V(-23, 27, -4), 1.8);                                 // Steg abwärts von S zu B
  gold(-17.5, 30, -3);                                                       // 9: über dem Steg (Sprung)
  gold(-34, 28.4, -11);                                                      // 10: auf B
  // D: jenseits einer 22-m-Schlucht, Anker in der Mitte an einem Mast aus der Tiefe
  turm(-63.7, -10, 16.6, 16, 31);
  { const m = kiste(-47, 2, 1.2, 1.2, SOCKEL, 40, M.metall); m.castShadow = true; }
  ausleger(V(-47, 40, 2), V(-47, 40, -8));
  gold(-47, 33, -8);                                                         // 11: im Schwung unter dem Anker
  gold(-68, 32.4, -14);                                                      // 12: auf D
  // D → H über eine 11-m-Lücke: hoher schmaler Turm W2 daneben, seine Westseite ist Lauf-Wand
  turm(-53.4, 4, 4, 14, 44, { dach: 'pyramide', dachMat: M.metall });
  laufwandX(-55.4, -2, 10, 29.5, 42, -1);
  turm(-62, 15, 14, 12, 31);
  gold(-55.9, 33.5, 4);                                                      // 13: am Wandlauf entlang W2
  kiste(-58, -4, 3, 3, 31, 33.5, M.metall);
  gold(-58, 35, -4);                                                         // 23: auf der Kiste auf D

  // ================= Ost: Kamin-Hüpfer zu C, Schiene zurück =================
  const kamine = [[17, 6, 30.5], [22.5, 9, 31.5], [28, 6, 32.5], [33.5, 9, 33.5]];
  for (const [x, z, y] of kamine) kiste(x, z, 2.6, 2.6, SOCKEL, y, M.stein);
  gold(28, 34.2, 6);                                                         // 14: auf dem dritten Kamin
  turm(46, 10, 14, 30, 34);                                                 // C: lang genug für den Schwung vom Schienen-Ende (v0.7: bis 30 m/s)
  gold(50, 35.4, 10);                                                        // 15: auf C
  // E: niedriger, im Osten; Schiene vom Glockenturm-Deck (62) lang hinunter über E zu C
  turm(44, -40, 16, 16, 26);
  gold(44, 27.4, -44);                                                       // 16: auf E
  schiene([V(8.4, 63, -62), V(20, 56, -56), V(34, 46, -48), V(40, 36, -36), V(44, 33, -22), V(46, 35.4, -10)], 60);
  gold(34, 47.2, -48);                                                       // 17: an der langen Schiene
  gold(44, 34.3, -22);                                                       // 18: am Ende der Schiene

  // ================= Süd (hinter S): Wand-Gasse über die Lücke, Anker-Kette zu K, Schiene zurück =================
  // Zwei Dächer mit je einer Wand an der Innenkante; dazwischen 8 m Luft. Von S (Kante z 12) in die Gasse springen,
  // an der Wand laufen, zur Gegenwand springen und auf P landen
  turm(-10, 22, 12, 12, 28);
  turm(10, 22, 12, 12, 28);
  kiste(-4.4, 22, 0.8, 12, 28, 34.5); kiste(4.4, 22, 0.8, 12, 28, 34.5);
  laufwandX(-4, 16, 28, 26.5, 34.5, 1); laufwandX(4, 16, 28, 26.5, 34.5, -1);
  gold(-3.3, 31.5, 21);                                                      // 19: in der Gasse an der Wand
  turm(0, 36, 10, 8, 27);                                                    // P: Landedach hinter der Gasse
  // K: Turm im Süden, zwei Anker davor an Masten aus der Tiefe
  turm(0, 93, 18, 34, 28);
  kiste(-7, 52, 1.2, 1.2, SOCKEL, 44, M.metall); kiste(7, 66, 1.2, 1.2, SOCKEL, 46, M.metall);
  ausleger(V(-7, 44, 52), V(-2, 44, 52));
  ausleger(V(7, 46, 66), V(2, 46, 66));
  gold(0, 31, 59);                                                           // 20: zwischen den Ankern
  gold(0, 29.4, 92);                                                         // 21: auf K
  schiene([V(-8, 29.2, 78), V(-22, 29, 66), V(-30, 28.6, 52), V(-30, 28, 40)], 40);   // von K Richtung Westen zurück
  turm(-30, 30, 10, 12, 26);
  gold(-30, 27.4, 30);                                                       // 22: am Ende der Süd-Schiene
  gold(-47, 41.5, 2);                                                        // 24: auf dem Mast über der Schlucht

  // ================= Ferne Türme (Kulisse, kein Weg) =================
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, r = 140 + rnd() * 260, b = 12 + rnd() * 18, top = 30 + rnd() * 110;
    turm(Math.cos(a) * r, Math.sin(a) * r, b, b * (0.7 + rnd() * 0.6), top, { dach: rnd() < 0.6 ? 'pyramide' : 'flach', dachMat: rnd() < 0.5 ? M.dach : M.metall, rand: false });
  }

  // ================= Fenster: kleine Flächen, ein Drittel warm an =================
  {
    const geo = new T.PlaneGeometry(1.1, 1.8);
    const mat = new T.MeshBasicMaterial({ color: '#ffffff' });
    const im = new T.InstancedMesh(geo, mat, fenster.length);
    const o = new T.Object3D(), an = new T.Color(PALETTE.fensterAn[0]), an2 = new T.Color(PALETTE.fensterAn[1]), aus = new T.Color(PALETTE.fensterAus);
    fenster.forEach(([x, y, z, dreh, istAn], i) => {
      o.position.set(x, y, z); o.rotation.set(0, dreh, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, istAn ? (i % 2 ? an : an2) : aus);
    });
    im.castShadow = false; gruppe.add(im);
  }

  // ================= Wolkenmeer: breite flache Ballen in der Tiefe, darunter dunkler Grund =================
  {
    const geo = new T.IcosahedronGeometry(1, 1), n = 220, im = new T.InstancedMesh(geo, M.wolke, n), o = new T.Object3D();
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 0.7) * 520;
      o.position.set(Math.cos(a) * r, -14 + rnd() * 8, Math.sin(a) * r);
      const s = 12 + rnd() * 30; o.scale.set(s * (1 + rnd()), s * (0.3 + rnd() * 0.25), s * (1 + rnd()));
      o.rotation.set(0, rnd() * 6, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    }
    im.receiveShadow = true; gruppe.add(im);
    const grund = netz(new T.PlaneGeometry(2400, 2400), new T.MeshBasicMaterial({ color: PALETTE.tiefe[2] }), false);
    grund.rotation.x = -Math.PI / 2; grund.position.y = -12;
  }

  return { gruppe, plattformen: [], parkour: null, anker, laufwaende, schienen, sammel };
}
