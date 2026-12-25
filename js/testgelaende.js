// Das Testgelände: ein Übungshof vor der Stadt. Ebene Fläche, ein Hügel, ein Steilhang, Kisten, Rampen, eine Wand für die Kamera,
// eine Laufbahn mit Metermarken und ein Parkour in acht Abschnitten (Treppe, Lücken, Balken, Säulen, Turm, weiter Sprung,
// fahrende Plattform, Ziel) mit Kontrollpunkten und Zeit. Jede Fläche hat ihren festen Körper.
import * as T from 'drei';
import { festerQuader, festerBoden, festeSaeule, festesNetz, Plattform } from './physik.js?v=v0.16';
import { Laufwand, Schiene, kurve, schieneBauen, wandMarkieren, ankerFeld } from './strecke.js?v=v0.16';
import { MOND, WELT, toon, glut } from './stoffe.js?v=v0.16';
import { PALETTE } from './farben.js?v=v0.16';
import { Bau } from './baukasten.js?v=v0.16';
import { Bauwerke } from './bauwerke.js?v=v0.16';
import { Lichter } from './lichter.js?v=v0.16';
import { himmelBauen } from './himmel.js?v=v0.16';
import { himmelsLaternen } from './dampf.js?v=v0.16';

export const START = new T.Vector3(0, 0, 6);
export const START_BLICK = 0; // Kamera schaut nach -Z, zum Parkour
export const NAME = 'Testgelände', UNTER = 'Zum Üben';
export const STAUB = PALETTE.wolke[0];

export function gelaendeBauen(szene, welt, { grafik } = {}) {
  const gruppe = new T.Group();
  szene.add(gruppe);
  const lichter = new Lichter(), H = new Bauwerke({ saat: 31, lichter }), B = H.bau, M = H.M;
  const HELL = [0.56, 0.56, 0.56];
  // aufgemalte Linien und Felder auf dem Boden
  const linie = toon('stein', { ton: true, muster: null, lage: 1 }); linie.polygonOffset = true; linie.polygonOffsetFactor = -1; linie.polygonOffsetUnits = -2;
  const strich = (x, z, b, t, h, y = 0.012) => B.flaeche(linie, [[x - b / 2, y, z + t / 2], [x + b / 2, y, z + t / 2], [x + b / 2, y, z - t / 2], [x - b / 2, y, z - t / 2]], [h, h, h * 1.04]);

  // Quader mit Unterkante auf y0 (Standard 0): x, z = Mitte, b/t = Breite (x) und Tiefe (z), h = Höhe; oben ein heller Rand
  const quader = (x, z, b, h, t, { y0 = 0, drehY = 0, stein = 'stein' } = {}) => {
    const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), drehY), p = new T.Vector3(x, y0 + h / 2, z);
    festerQuader(welt, p, { x: b / 2, y: h / 2, z: t / 2 }, q);
    const ton = H.tonwert(0.05), kopf = Math.min(0.22, h * 0.4), klein = Math.min(b, t) < 0.9;
    B.kiste(M[stein], x, z, b, t, y0, y0 + h - (klein ? 0 : kopf), { dreh: drehY, ton, fase: 0.05, ohne: y0 > 0 ? '' : '-y' });
    if (!klein) B.kiste(M[stein], x, z, b + 0.1, t + 0.1, y0 + h - kopf, y0 + h, { dreh: drehY, ton: ton.map(v => v * 1.14), fase: 0.06, ohne: '' });
  };
  // schräge Platte (Rampe): Mitte, Neigung w um x, Breite, Länge
  const rampe = (p, w, b, l) => {
    const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), w);
    festerQuader(welt, p, { x: b / 2, y: 0.2, z: l / 2 }, q);
    B.quader(M.stein2, new T.Matrix4().compose(p, q, new T.Vector3(1, 1, 1)), b / 2, 0.2, l / 2, { ton: HELL, fase: 0.05, ohne: '' });
  };
  // Mast mit Fuß, Kopf bei y = h
  const mast = (x, z, h, r0, r1, rFest) => {
    festeSaeule(welt, new T.Vector3(x, h / 2, z), h / 2, rFest);
    B.rund(M.eisen, x, z, r0 * 1.8, r0 * 1.2, 0, 0.5, { seiten: 10 }); B.rund(M.eisen, x, z, r0, r1, 0.5, h, { seiten: 10 }); B.rund(M.metall, x, z, r1 * 1.5, r1 * 1.5, h - 0.35, h, { seiten: 10 });
  };

  // ---------- Boden ----------
  const flaeche = new T.Mesh(new T.PlaneGeometry(3000, 3000), toon('stein2', { muster: 'mauer' }));
  flaeche.rotation.x = -Math.PI / 2; flaeche.receiveShadow = true; gruppe.add(flaeche);
  festerBoden(welt, 0);

  // ---------- Hügel (sanft, begehbar) und Steilhang (zu steil zum Hochlaufen) ----------
  huegel(-38, 22, 26, 7);
  huegel(-30, -26, 8, 7);
  function huegel(cx, cz, R, H) {
    const ringe = 36, teile = 96, pos = [], idx = [];
    const hoehe = r => H * (Math.cos(Math.PI * Math.min(r / R, 1)) + 1) / 2 - (r >= R ? 0.06 : 0);
    pos.push(cx, hoehe(0), cz);
    for (let i = 1; i <= ringe; i++) {
      const r = R * i / ringe;
      for (let j = 0; j < teile; j++) { const a = j / teile * Math.PI * 2; pos.push(cx + Math.cos(a) * r, hoehe(r), cz + Math.sin(a) * r); }
    }
    for (let j = 0; j < teile; j++) idx.push(0, 1 + (j + 1) % teile, 1 + j);
    for (let i = 1; i < ringe; i++) {
      const a0 = 1 + (i - 1) * teile, a1 = 1 + i * teile;
      for (let j = 0; j < teile; j++) {
        const j1 = (j + 1) % teile;
        idx.push(a0 + j, a0 + j1, a1 + j, a0 + j1, a1 + j1, a1 + j);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, toon('gruen', { muster: null })); m.castShadow = m.receiveShadow = true; m.layers.enable(1); gruppe.add(m);
    festesNetz(welt, geo);
  }

  // ---------- Kisten nahe am Start: wie hoch komme ich? (bis 1,5 m mit einem Sprung, darüber mit Doppelsprung) ----------
  [[0.5, '0,5 m'], [1.0, '1 m'], [1.5, '1,5 m'], [2.0, '2 m']].forEach(([h, t], i) => {
    const x = -7 - i * 3.2;
    quader(x, 6, 2, h, 2);
    schild(t, x, 7.6, 0);
  });
  [[2.5, '2,5 m'], [3.0, '3 m']].forEach(([h, t], i) => {
    const x = -7 - i * 3.2;
    quader(x, 10.5, 2, h, 2);
    schild(t + ' (Doppelsprung)', x, 12.1, 0);
  });

  // ---------- Rampen: 20°, 35° (noch begehbar), 50° (zu steil) ----------
  [[20, '20°'], [35, '35°'], [50, '50°']].forEach(([grad, t], i) => {
    const w = grad * Math.PI / 180, laenge = 9, x = 14 + i * 5;
    rampe(new T.Vector3(x, Math.sin(w) * laenge / 2 - 0.2 * Math.cos(w), 12), w, 3.4, laenge);
    // Plattform oben, damit man von der flachen Rampe aus weiterkommt
    const oben = Math.sin(w) * laenge;
    if (grad < 50) quader(x, 12 - Math.cos(w) * laenge / 2 - 1.5, 3.4, oben, 3);
    schild(t, x, 12 + Math.cos(w) * laenge / 2 + 1.2, 0);
  });

  // ---------- Wand für die Kamera (Rücken an die Wand, Kamera darf nicht hindurch) ----------
  quader(30, -6, 0.6, 3.5, 22);
  quader(26, -17, 8, 3.5, 0.6);

  // ---------- Laufbahn mit Metermarken (für Tempo und Sprungweite) ----------
  for (let m = 0; m <= 50; m += 5) {
    strich(-3, 2 + m, 3, m % 10 === 0 ? 0.14 : 0.07, 0.62);
    if (m % 10 === 0) schild(m + ' m', -5.6, 2 + m, Math.PI / 2, true);
  }

  // ---------- Parkour: Start am Bogen, acht Abschnitte, Kontrollpunkte, Ziel mit Fahne ----------
  const plattformen = [], kante = glut(PALETTE.orange[1], 1.25);
  const parkour = { kontrollpunkte: [], startZ: -3.2, x: 6 };
  const X = 6;
  // Kontrollpunkt: schmale Säule mit leuchtendem Kopf; Berühren merkt den Punkt (R bringt dorthin zurück)
  function kp(x, y, zz, name) {
    B.rund(M.eisen, x, zz, 0.12, 0.06, y, y + 1.3, { seiten: 8 });
    const k = new T.Mesh(new T.OctahedronGeometry(0.17), new T.MeshBasicMaterial({ color: PALETTE.eisen[0] })); k.position.set(x, y + 1.5, zz); gruppe.add(k);
    parkour.kontrollpunkte.push({ p: new T.Vector3(x, y, zz), blick: Math.PI, name, kopf: k });
  }
  // Startbogen
  for (const sx of [-2.1, 2.1]) quader(X + sx, -3.2, 0.3, 3.2, 0.3);
  quader(X, -3.2, 4.5, 0.5, 0.3, { y0: 3.2 });
  schild('Parkour · Start', X, -2.8, 0, false, 1.9);

  // 1 Treppe: 6 Stufen à 25 cm
  let z = -4;
  for (let i = 0; i < 6; i++) quader(X, z - 0.225 - i * 0.45, 3, 0.25 * (i + 1), 0.45);
  z -= 6 * 0.45;
  quader(X, z - 1.5, 3, 1.5, 3);
  z -= 3;
  // 2 Lücken: 2 und 3 m mit einem Sprung, 4 m mit Anlauf, 5,5 m mit Doppelsprung
  for (const [l, txt] of [[2, '2 m'], [3, '3 m'], [4, '4 m · rennen'], [5.5, '5,5 m · Doppelsprung']]) {
    schild(txt, X, z - l / 2, 0, true, 0.01);
    z -= l;
    quader(X, z - 1.2, 2.4, 1.5, 2.4);
    z -= 2.4;
  }
  kp(X + 0.8, 1.5, z + 1.6, 'Lücken');
  // 3 Balken: 8 m gerade, dann Zickzack (je 6 m, 30°)
  quader(X, z - 4, 0.3, 1.5, 8);
  schild('Balken 30 cm', X + 1.4, z - 1, 0, false, 0);
  z -= 8;
  quader(X, z - 0.5, 1, 1.5, 1); z -= 1;
  const balken = (x0, z0, l, w) => { const dx = Math.sin(w), dz = -Math.cos(w); quader(x0 + dx * l / 2, z0 + dz * l / 2, 0.3, 1.5, l, { drehY: -w }); return [x0 + dx * l, z0 + dz * l]; };
  let [bx, bz] = balken(X, z, 6, Math.PI / 6);
  quader(bx, bz - 0.5, 1, 1.5, 1);
  [bx, bz] = balken(bx, bz - 1, 6, -Math.PI / 6);
  z = bz;
  quader(X, z - 1.5, 3, 1.5, 3);
  kp(X + 0.9, 1.5, z - 1.5, 'Balken');
  z -= 3;
  // 4 Säulen: jede 90 cm höher, bis 6 m
  [2.4, 3.3, 4.2, 5.1, 6.0].forEach((h, i) => {
    const sx = X + (i % 2 ? 1.2 : -1.2), sz = z - 1.6 - i * 2.5;
    festeSaeule(welt, new T.Vector3(sx, h / 2, sz), h / 2, 0.6);
    B.rund(M.stein3, sx, sz, 0.72, 0.66, 0, 0.3, { seiten: 14 }); B.rund(M.stein3, sx, sz, 0.56, 0.54, 0.3, h - 0.25, { seiten: 14 }); B.rund(M.stein3, sx, sz, 0.64, 0.64, h - 0.25, h, { seiten: 14, ton: HELL });
  });
  schild('Säulen · je 90 cm höher', X + 3, z - 1, 0);
  z -= 1.6 + 4 * 2.5 + 0.6;
  // 5 Turm 8,5 m: vom letzten Säulenkopf mit Doppelsprung oder an der Kante hochziehen
  z -= 1.3;
  quader(X, z - 2, 4, 8.5, 4);
  schild('Turm 8,5 m · Doppelsprung oder Kante', X + 2.9, z + 0.4, 0);
  kp(X + 1.2, 8.5, z - 2.8, 'Turm');
  z -= 4;
  // 6 Weiter Sprung nach unten: 6 m Lücke auf eine Plattform in 7 m Höhe (rennen und Doppelsprung)
  schild('6 m · rennen + Doppelsprung', X, z - 3, 0, true, 0.01);
  z -= 6;
  quader(X, z - 1.5, 3, 7, 3);
  z -= 3;
  // 7 Fahrende Plattform über 12 m (warten, aufspringen, mitfahren)
  plattform({ x: X, y: 6.8, z: z - 1.6 }, { x: X, y: 6.8, z: z - 12.4 }, { x: 1.4, y: 0.2, z: 1.4 }, 4);
  schild('mitfahren', X, z - 7, 0, true, 0.01);
  z -= 14;
  // 8 Ziel
  quader(X, z - 2, 4, 7, 4);
  parkour.ziel = new T.Vector3(X, 7, z - 2);
  B.rund(M.eisen, X + 1.2, z - 2.8, 0.07, 0.04, 7, 9.9, { seiten: 6 });
  const tuch = toon('dach', { ton: true, muster: null, beidseitig: true });
  for (let i = 0; i < 4; i++) { const u = 0.4 * i, w = q => Math.sin(q * 3.2) * 0.12; B.flaeche(tuch, [[X + 1.24 + u, 8.95, z - 2.8 + w(u)], [X + 1.64 + u, 8.95, z - 2.8 + w(u + 0.4)], [X + 1.64 + u, 9.8, z - 2.8 + w(u + 0.4)], [X + 1.24 + u, 9.8, z - 2.8 + w(u)]], i % 2 ? [0.44, 0.44, 0.44] : [0.56, 0.56, 0.56]); }
  schild('Ziel', X - 1.2, z - 0.4, 0, false, 7);
  // Abstieg: Treppe an der Seite des Ziels hinunter
  for (let i = 0; i < 27; i++) quader(X - 2.6 - 0.3, z - 3.6 + i * 0.5, 1.6, 7 - 0.25 * (i + 1), 0.5);

  // ---------- Fahrende Plattform zwischen zwei Blöcken und ein Aufzug ----------
  quader(40, 2, 3, 2, 3);
  quader(40, -16, 3, 2, 3);
  schild('fahrende Plattform', 42.2, 3.6, 0);
  plattform({ x: 40, y: 1.8, z: -2.2 }, { x: 40, y: 1.8, z: -11.8 }, { x: 1.4, y: 0.2, z: 1.4 }, 4.5);
  quader(46, -16, 3, 6, 3);
  plattform({ x: 46, y: 0.2, z: -12.6 }, { x: 46, y: 5.8, z: -12.6 }, { x: 1.3, y: 0.2, z: 1.3 }, 3.5);
  schild('Aufzug 6 m', 48.2, -11, 0);
  function plattform(a, e, halb, dauer) {
    const pl = new Plattform(welt, a, e, halb, dauer);
    // eigenes kleines Netz um den Nullpunkt, damit es mitfährt: Holzplatte mit orange Kante
    const C = new Bau({ feld: 5000 }), m = new T.Matrix4();
    C.quader(M.eisen, m, halb.x, halb.y, halb.z, { fase: 0.06, ohne: '' });
    C.quader(M.holz, new T.Matrix4().makeTranslation(0, halb.y - 0.02, 0), halb.x - 0.12, 0.03, halb.z - 0.12, { fase: 0.01, ohne: '-y', ton: HELL });
    C.quader(kante, m, halb.x + 0.02, 0.05, halb.z + 0.02, { fase: 0, ohne: '+y-y' });
    pl.netz = new T.Group(); C.backen(pl.netz, { schatten: () => false }); for (const n of pl.netz.children) n.layers.disable(1);
    pl.netz.position.set(a.x, a.y, a.z); gruppe.add(pl.netz);
    plattformen.push(pl);
  }

  // ---------- Tempobahn (M0b): 300 m gerade bei z = 70, Marken alle 10 m, zum Hochschaukeln mit der Slide-Sprung-Kette ----------
  {
    const Z = 70, X0 = -150, L = 300;
    for (let i = 0; i < 6; i++) strich(X0 + L * (i + 0.5) / 6, Z, L / 6, 6, 0.4, 0.008);
    for (let m = 0; m <= L; m += 10) {
      strich(X0 + m, Z, m % 50 === 0 ? 0.3 : 0.1, 6, 0.7);
      if (m % 50 === 0) H.laterne(X0 + m, 0, Z + 3.6, { h: 4.2, r: 13 });
      if (m % 50 === 0) schild(m + ' m', X0 + m, Z - 4.2, Math.PI / 2, true);
    }
    schild('Tempobahn 300 m', X0 - 1.5, Z + 4.2, -Math.PI / 2);
  }

  // ---------- Haken-Strecke (M1): Rampe auf einen Startturm (10 m), vier Ankermasten (22 m) alle 22 m, Zielturm (8 m) ----------
  // Lage bei x = -70, Richtung -z. Masten wechseln die Seite (±4 m), damit der Schwung leicht pendelt.
  const anker = [];
  {
    const X = -70, H0 = 10, w = 25 * Math.PI / 180, laenge = H0 / Math.sin(w);
    rampe(new T.Vector3(X, H0 / 2 - 0.2 * Math.cos(w), -2 - Math.cos(w) * laenge / 2), w, 4, laenge);
    schild('Haken-Strecke · E halten', X + 3.4, -1, 0);
    const zStart = -2 - Math.cos(w) * laenge - 3;
    quader(X, zStart, 6, H0, 6);
    [[X - 4, zStart - 18], [X + 4, zStart - 40], [X - 4, zStart - 62], [X + 4, zStart - 84]].forEach(([x, z]) => {
      mast(x, z, 19.4, 0.45, 0.3, 0.4); B.balken(M.eisen, new T.Vector3(x, 19.4, z), new T.Vector3(x, 21.4, z), 0.12);
      anker.push(new T.Vector3(x, 22, z));
    });
    quader(X, zStart - 106, 14, 8, 14);
    schild("Ziel Haken", X, zStart - 98.8, 0, false, 8);
    // zwei freie Anker über dem Boden nahe dem Start zum Ausprobieren
    for (const [x, z] of [[-24, 30], [-36, 30]]) {
      mast(x, z, 13.4, 0.4, 0.25, 0.35);
      anker.push(new T.Vector3(x, 14, z));
    }
  }

  // ---------- Wandlauf und Gleiten (M2) ----------
  const laufwaende = [], schienen = [];
  // Lauf-Wand als Quader: Mitte (x, z), Länge entlang z, Höhe; Läuferseite +x (seite 1) oder -x (seite -1)
  const laufwandZ = (x, z0, z1, h, seite, y0 = 0) => {
    const dicke = 0.8, zm = (z0 + z1) / 2, l = Math.abs(z1 - z0);
    quader(x, zm, dicke, h, l, { y0 });
    const fx = x + seite * dicke / 2;
    const w = new Laufwand({ x: fx, z: z0 }, { x: fx, z: z1 }, { x: seite, z: 0 }, y0, y0 + h);
    wandMarkieren(gruppe, w); laufwaende.push(w);
    return w;
  };
  const schiene = (stuetzen, n) => { const sch = new Schiene(kurve(stuetzen, n)); schieneBauen(gruppe, sch, { bau: B, fussBis: 0 }); schienen.push(sch); return sch; };
  // Übungsplatz (x 50 … 60): eine Lauf-Wand links und rechts einer Gasse, eine flache Schiene daneben
  laufwandZ(55, 24, 50, 5, 1);
  laufwandZ(61, 24, 50, 5, -1);
  schild('Wandlauf · schräg anlaufen, springen', 58, 21.5, Math.PI);
  schiene([new T.Vector3(48, 1.1, 22), new T.Vector3(48, 1.6, 36), new T.Vector3(47, 1.1, 50)], 24);
  schild('Schiene · draufspringen', 48, 19.5, Math.PI);
  // Kette Wand → Haken → Gleiten (x um 90, Richtung -z): Anlauf, Lauf-Wand links (7 m hoch, 24 m), Mast mit Anker,
  // gebogene Schiene von 9 m auf 3 m hinunter, Landeplatz
  {
    const X = 90;
    schild('Kette · Wand → Haken → Schiene', X, 16, Math.PI);
    laufwandZ(X - 3, 6, -20, 7, 1);
    // Mast steht seitlich, ein Ausleger trägt den Anker genau über der Laufspur (x = X - 2)
    mast(X + 4, -27, 25.4, 0.45, 0.3, 0.4);
    B.balken(M.eisen, new T.Vector3(X + 4, 25, -27), new T.Vector3(X - 2.3, 25, -27), 0.24, 0.3); B.balken(M.eisen, new T.Vector3(X + 4, 21.5, -27), new T.Vector3(X, 25, -27), 0.14);
    anker.push(new T.Vector3(X - 2, 24, -27));
    schiene([new T.Vector3(X - 2, 7, -44), new T.Vector3(X - 2, 6.4, -58), new T.Vector3(X - 1.5, 5, -72), new T.Vector3(X, 3.2, -86)], 40);
    quader(X, -93, 8, 3, 8);
    schild('Ende Kette', X, -88.6, Math.PI, false, 3);
  }

  // ---------- Schilder ----------
  function schild(text, x, zz, drehY, liegend = false, hoch = 0) {
    const c = document.createElement('canvas'), W = 512, h = 128;
    c.width = W; c.height = h;
    const g = c.getContext('2d');
    if (!liegend) {
      // dunkle Tafel mit gefasten Ecken und Rahmen
      const f = 22, rand = (i, farbe) => { g.fillStyle = farbe; g.beginPath(); g.moveTo(f, i); g.lineTo(W - i, i); g.lineTo(W - i, h - f); g.lineTo(W - f, h - i); g.lineTo(i, h - i); g.lineTo(i, f); g.fill(); };
      rand(0, PALETTE.eisen[0]); rand(5, '#1A1838');
    }
    g.fillStyle = liegend ? PALETTE.stein[0] : '#F4EFE6';
    g.font = '600 64px Figtree, system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, W / 2, 68, W - 44);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(2, 0.5), new T.MeshBasicMaterial({ map: tex, transparent: true, side: liegend ? T.FrontSide : T.DoubleSide, alphaTest: 0.05 }));
    if (liegend) { m.rotation.set(-Math.PI / 2, 0, drehY); m.position.set(x, 0.02 + hoch, zz); }
    else {
      m.material.side = T.FrontSide; m.position.set(x + Math.sin(drehY) * 0.04, 1.1 + hoch, zz + Math.cos(drehY) * 0.04); m.rotation.y = drehY;
      const rueck = m.clone(); rueck.position.set(x - Math.sin(drehY) * 0.04, 1.1 + hoch, zz - Math.cos(drehY) * 0.04); rueck.rotation.y = drehY + Math.PI; gruppe.add(rueck);
      B.kiste(M.eisen, x, zz, 0.07, 0.07, hoch, 1.3 + hoch, { dreh: drehY, fase: 0.01 });
    }
    gruppe.add(m);
  }

  // ---------- Licht, Himmel, Stadt am Horizont ----------
  for (const [x, z] of [[-10, -6], [12, 3], [-16, 14], [2, 18], [24, 18], [-10, 40], [1.5, -28], [12, -44], [1, -62], [36, 8], [52, 34], [64, 34], [-62, 2], [-60, -40], [-80, -70], [84, 12], [96, -14], [82, -56], [98, -80], [-30, 38]])
    H.laterne(x, 0, z, { h: 4.4, r: 13 });
  H.ferne(gruppe, { innen: 190, mitte: 400, aussen: 1100 });
  ankerFeld(gruppe, anker, { lichter });
  H.fertig(gruppe);
  lichter.bauen(gruppe);
  himmelsLaternen(gruppe);
  const kuppel = himmelBauen(szene);
  WELT.dunstOben.value = -10; WELT.dunstUnten.value = -30;   // kein Dunst am Boden: hier will man alles sehen
  if (grafik) {
    grafik.nachtLicht(MOND, { mitte: new T.Vector3(0, 0, -10), feld: 150, zahlen: WELT.lampenZahl });
    grafik.kamera.far = 1700; grafik.kamera.near = 0.08; grafik.kamera.updateProjectionMatrix();
  }
  const bild = (dt, kamera, fuss) => { WELT.zeit.value += dt; kuppel.position.copy(kamera.position); lichter.bild(kamera, fuss); };
  return { gruppe, plattformen, parkour, anker, laufwaende, schienen, bild };
}
