// Hochhaus-Gelände (v0.5, Wunsch 15.12.): riesige einfarbige Hochhäuser in einem Raster mit breiten Straßen, zum Üben mit
// dem Wurfhaken. Jedes Haus hat eine Farbe (helle Grautöne, kein Muster), an den Straßenseiten Anker in Stockwerk-Abständen,
// so dass man sich von Haus zu Haus schwingen und auch hochhangeln kann (Anker höher greifen, Seil zieht ein, oben loslassen).
// In der Mitte ein freier Platz zum Starten mit Stufen-Blöcken, Lauf-Wänden unten an den Häusern und Schienen von den
// Dächern des inneren Rings hinunter. Maße aus den Tempo-Werten: Straßen 30–40 m (Hakenreichweite 34 m), Anker alle ~22 m hoch.
import * as T from 'drei';
import { festerQuader, festerBoden } from './physik.js?v=v0.10';
import { PALETTE } from './farben.js?v=v0.10';
import { Laufwand, Schiene, kurve, schieneBauen, wandMarkieren } from './strecke.js?v=v0.10';

export const START = new T.Vector3(0, 0, 10);
export const START_BLICK = 0;   // Blick nach -z
export const STAUB = '#9a9790';
const RASTER = 64;

export function gelaendeBauen(szene, welt, { grafik } = {}) {
  if (grafik) {
    // weite Sicht für die hohen Häuser, heller Dunst wie im Testgelände
    grafik.szene.fog = new T.Fog('#cdd6de', 160, 1100);
    grafik.kamera.far = 1600; grafik.kamera.updateProjectionMatrix();
    const sk = grafik.sonne.shadow.camera; sk.left = -48; sk.right = 48; sk.top = 48; sk.bottom = -48; sk.far = 220; sk.updateProjectionMatrix();
  }
  const gruppe = new T.Group(); szene.add(gruppe);
  const anker = [], laufwaende = [], schienen = [], sammel = [];
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const farben = ['#e3e5e7', '#d6d9dc', '#cfd2cc', '#dcd8d1', '#c9ced3', '#e8e4dc'];
  const mats = farben.map(f => new T.MeshStandardMaterial({ color: f, roughness: 0.92, metalness: 0 }));
  const netz = (geo, mat) => { const m = new T.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; gruppe.add(m); return m; };
  const kiste = (x, z, b, t, y0, y1, mat) => {
    const h = y1 - y0, m = netz(new T.BoxGeometry(b, h, t), mat);
    m.position.set(x, y0 + h / 2, z);
    festerQuader(welt, m.position, { x: b / 2, y: h / 2, z: t / 2 });
    return m;
  };

  // ---------- Boden: eine Farbe, etwas dunkler als die Häuser ----------
  const boden = netz(new T.PlaneGeometry(3000, 3000), new T.MeshStandardMaterial({ color: '#a9adb0', roughness: 1 }));
  boden.rotation.x = -Math.PI / 2; boden.castShadow = false;
  festerBoden(welt, 0);

  // ---------- Häuser im Raster (Mitte frei als Platz) ----------
  const haeuser = [];
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    if (i === 0 && j === 0) continue;
    const ring = Math.max(Math.abs(i), Math.abs(j));
    const b = 24 + Math.round(rnd() * 8), t = 24 + Math.round(rnd() * 8);
    const top = ring === 1 ? 54 + Math.round(rnd() * 30) : ring === 2 ? 100 + Math.round(rnd() * 70) : 150 + Math.round(rnd() * 110);
    const x = i * RASTER, z = j * RASTER, mat = mats[(i * 7 + j * 3 + 21) % mats.length];
    kiste(x, z, b, t, 0, top, mat);
    haeuser.push({ x, z, b, t, top, ring });
  }

  // ---------- Anker an den Fassaden: Ausleger 1,6 m vor der Wand, je Seite zwei Reihen versetzt, alle 22 m höher ----------
  const ankerOrte = [];
  for (const H of haeuser) {
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const len = nx ? H.t : H.b, halb = nx ? H.b / 2 : H.t / 2;
      for (let y = 14, k = 0; y < H.top - 4; y += 22, k++) {
        for (const s of [-1, 1]) {
          const u = s * len * 0.3, yy = y + (s > 0 ? 11 : 0) * (k % 2 ? 1 : 0) + (s < 0 && k % 2 === 0 ? 0 : 0);
          if (yy > H.top - 4) continue;
          const wx = H.x + nx * halb + (nz ? u : 0), wz = H.z + nz * halb + (nx ? u : 0);
          ankerOrte.push({ p: new T.Vector3(wx + nx * 1.6, yy, wz + nz * 1.6), w: new T.Vector3(wx, yy, wz) });
        }
      }
    }
  }
  {
    const kopfGeo = new T.OctahedronGeometry(0.42);
    const kopfMat = new T.MeshStandardMaterial({ color: PALETTE.orange[1], emissive: PALETTE.orange[2], emissiveIntensity: 0.6, roughness: 0.6, flatShading: true });
    const armGeo = new T.BoxGeometry(0.22, 0.22, 1);
    const armMat = new T.MeshStandardMaterial({ color: '#7d8186', roughness: 0.8 });
    const kopf = new T.InstancedMesh(kopfGeo, kopfMat, ankerOrte.length), arm = new T.InstancedMesh(armGeo, armMat, ankerOrte.length);
    const o = new T.Object3D();
    ankerOrte.forEach((A, i) => {
      o.position.copy(A.p); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); kopf.setMatrixAt(i, o.matrix);
      o.position.copy(A.p).add(A.w).multiplyScalar(0.5); o.lookAt(A.p); o.scale.set(1, 1, A.p.distanceTo(A.w)); o.updateMatrix(); arm.setMatrixAt(i, o.matrix);
      anker.push(A.p);
    });
    kopf.castShadow = true; arm.castShadow = true;
    gruppe.add(kopf, arm);
  }

  // ---------- Platz in der Mitte: Stufen-Blöcke und Lauf-Wände unten an den Häusern des inneren Rings ----------
  const stufe = new T.MeshStandardMaterial({ color: '#bfc3c6', roughness: 0.95 });
  kiste(-18, -14, 8, 8, 0, 3, stufe); kiste(-18, -22, 8, 8, 0, 6, stufe); kiste(-10, -24, 8, 6, 0, 9, stufe);
  kiste(18, 18, 10, 10, 0, 4, stufe);
  for (const H of haeuser.filter(h => h.ring === 1 && (h.x === 0 || h.z === 0))) {
    // die Seite, die zum Platz zeigt
    const nx = -Math.sign(H.x), nz = -Math.sign(H.z);
    let w;
    if (nx) { const fx = H.x + nx * H.b / 2; w = new Laufwand({ x: fx, z: H.z - H.t / 2 + 1 }, { x: fx, z: H.z + H.t / 2 - 1 }, { x: nx, z: 0 }, 0, 18); }
    else { const fz = H.z + nz * H.t / 2; w = new Laufwand({ x: H.x - H.b / 2 + 1, z: fz }, { x: H.x + H.b / 2 - 1, z: fz }, { x: 0, z: nz }, 0, 18); }
    wandMarkieren(gruppe, w); laufwaende.push(w);
  }

  // ---------- Schienen: von den Dächern der Eck-Häuser im inneren Ring über die Straße zum Platz hinunter ----------
  for (const H of haeuser.filter(h => h.ring === 1 && h.x !== 0 && h.z !== 0)) {
    const sx = -Math.sign(H.x), sz = -Math.sign(H.z);
    const a = new T.Vector3(H.x + sx * (H.b / 2 - 3), H.top + 1.0, H.z + sz * (H.t / 2 - 3));
    const e = new T.Vector3(sx * -6, 1.4, sz * -6);   // endet kurz vor der Platzmitte, dann geht es fliegend weiter
    const m1 = new T.Vector3().lerpVectors(a, e, 0.35); m1.y = a.y * 0.62 + 2;
    const m2 = new T.Vector3().lerpVectors(a, e, 0.75); m2.y = a.y * 0.2 + 2;
    const s = new Schiene(kurve([a, m1, m2, e], 60)); schieneBauen(gruppe, s, { stuetzen: false }); schienen.push(s);
  }

  // ---------- Schräge Hochhäuser in der Luft (v0.7, Wunsch 15.12.): gekippte Türme über den Straßen, oben begehbar ----------
  // a = Mitte der Oberkante am unteren Ende, gier = Richtung nach oben (0 = -z), steig = Neigung (unter STEIG_MAX, also
  // hinauf zu rennen, hinab mit Hangschub), kipp = leichte Querneigung. Orange Kanten oben = zum Laufen, Anker unten an den
  // Seiten = zum Hinschwingen. Der erste steht mit dem Fuß im Platz und ist die Auffahrt.
  const schraegMat = new T.MeshStandardMaterial({ color: '#b9c0c8', roughness: 0.9 });
  const kanteMat = new T.MeshStandardMaterial({ color: PALETTE.orange[1], emissive: PALETTE.orange[2], emissiveIntensity: 0.5, roughness: 0.7 });
  const schraeg = [];
  const kippHaus = ([ax, ay, az], gier, steig, kipp, len, breite = 12, dicke = 10) => {
    const q = new T.Quaternion().setFromEuler(new T.Euler(steig * Math.PI / 180, gier * Math.PI / 180, kipp * Math.PI / 180, 'YXZ'));
    const vor = new T.Vector3(0, 0, -1).applyQuaternion(q), hoch = new T.Vector3(0, 1, 0).applyQuaternion(q), quer = new T.Vector3(1, 0, 0).applyQuaternion(q);
    const a = new T.Vector3(ax, ay, az);
    const mitte = a.clone().addScaledVector(vor, len / 2).addScaledVector(hoch, -dicke / 2);
    const m = netz(new T.BoxGeometry(breite, dicke, len), schraegMat);
    m.position.copy(mitte); m.quaternion.copy(q);
    festerQuader(welt, mitte, { x: breite / 2, y: dicke / 2, z: len / 2 }, q);
    for (const sx of [-1, 1]) {
      const k = new T.Mesh(new T.BoxGeometry(0.35, 0.12, len), kanteMat);
      k.position.set(sx * (breite / 2 - 0.2), dicke / 2 + 0.04, 0); m.add(k);
    }
    // Anker unter den Seitenkanten, alle ~18 m
    for (let t = 10; t < len - 4; t += 18) for (const sx of [-1, 1])
      ankerExtra.push(a.clone().addScaledVector(vor, t).addScaledVector(quer, sx * (breite / 2 + 1.6)).addScaledVector(hoch, -dicke - 0.6));
    const oben = a.clone().addScaledVector(vor, len);
    schraeg.push({ a, oben, vor, hoch, len, breite, dicke });
    return { a, oben, vor, hoch };
  };
  const ankerExtra = [];
  const k1 = kippHaus([-32, 0, -10], 0, 24, 0, 84);              // Auffahrt vom Platz nach Norden, endet bei ~34 m in der Luft
  const k2 = kippHaus([32, 30, 52], 180, 20, -6, 76);            // über der Straße im Süden-Osten, schwebend
  const k3 = kippHaus([-50, 66, 32], 90, 22, 8, 90);             // nach Westen, hoch
  const k4 = kippHaus([96, 42, 22], 0, 23, 0, 86);               // Ost-Straße nach Norden
  const k5 = kippHaus([-20, 108, -96], -90, 18, 10, 96, 14);     // ganz oben quer über die Nordstraße
  const k6 = kippHaus([-96, 70, 60], 180, 30, -5, 70);           // steil, Süd-West
  {
    const geo = new T.OctahedronGeometry(0.42);
    const mat = new T.MeshStandardMaterial({ color: PALETTE.orange[1], emissive: PALETTE.orange[2], emissiveIntensity: 0.6, roughness: 0.6, flatShading: true });
    const im = new T.InstancedMesh(geo, mat, ankerExtra.length), o = new T.Object3D();
    ankerExtra.forEach((p, i) => { o.position.copy(p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); anker.push(p); });
    gruppe.add(im);
  }

  // ---------- Gold-Splitter als Ziele: auf Dächern, im Schwung zwischen den Häusern, an den Schienen ----------
  for (const H of haeuser.filter(h => h.ring === 1)) sammel.push(new T.Vector3(H.x, H.top + 1.4, H.z));
  for (const [x, y, z] of [[0, 30, -32], [32, 36, 0], [-32, 24, 0], [0, 42, 32]]) sammel.push(new T.Vector3(x, y, z));
  // oben auf den schrägen Häusern, kurz vor dem Ende
  for (const k of [k1, k3, k5]) sammel.push(k.oben.clone().addScaledVector(k.vor, -6).addScaledVector(k.hoch, 1.4));

  return { gruppe, plattformen: [], parkour: null, anker, laufwaende, schienen, sammel, schraeg };
}
