// Bauplatz: Bausteine, mit denen die Viertel ihre Wege bauen. Jeder legt Bild (Bauwerke) und feste Form (Physik) zusammen an und
// trägt Anker, Lauf-Wände, Schienen, Aufwinde und Funde in die Listen der Karte ein.
import * as T from 'drei';
import { festerQuader } from './physik.js?v=v0.17';
import { Laufwand, Schiene, kurve, schieneBauen, wandMarkieren } from './strecke.js?v=v0.17';

export const SOCKEL = -70;       // feste Formen reichen bis unter das Wolkenmeer
const V = (x, y, z) => new T.Vector3(x, y, z);

export function bauplatz({ gruppe, welt, H, anker, laufwaende, schienen, sammel, sterne, winde }) {
  const B = H.bau, M = H.M;
  // feste Form ohne Bild: Mitte x/z, Breite b (x), Tiefe t (z), von y0 bis y1
  const fest = (x, z, b, t, y0, y1) => festerQuader(welt, V(x, (y0 + y1) / 2, z), { x: b / 2, y: (y1 - y0) / 2, z: t / 2 });
  const haus = (x, z, b, t, top, o = {}) => { fest(x, z, b, t, SOCKEL, top); return H.haus(x, z, b, t, top, o); };
  // Kiste mit Bild und fester Form (Dach-Kästen, Stufen)
  const kasten = (x, z, b, t, y0, y1, stoff = M.metall, o = {}) => { fest(x, z, b, t, y0, y1); B.kiste(stoff, x, z, b, t, y0, y1, { fase: 0.08, ton: H.tonwert(), ...o }); };
  // Steg von p nach q, oben bündig: Bohlen auf zwei Trägern, an den Enden Laternen
  const steg = (p, q, br = 1.6) => {
    const d = V().subVectors(q, p), l = d.length(), mitte = V().addVectors(p, q).multiplyScalar(0.5), o = new T.Object3D();
    o.position.copy(mitte); o.position.y -= 0.175; o.lookAt(o.position.clone().add(d)); o.updateMatrix();
    festerQuader(welt, o.position, { x: br / 2, y: 0.175, z: l / 2 }, o.quaternion);
    const quer = V(1, 0, 0).applyQuaternion(o.quaternion), n = Math.round(l / 0.42);
    for (let i = 0; i < n; i++) { const m = new T.Matrix4().makeTranslation(0, 0.105, ((i + 0.5) / n - 0.5) * l).premultiply(o.matrix); B.quader(M.holz, m, br / 2 + (i % 3) * 0.04, 0.07, l / n / 2 - 0.02, { fase: 0.02, ohne: '', ton: H.tonwert(0.16) }); }
    for (const s of [-1, 1]) { const a = p.clone().addScaledVector(quer, s * br * 0.36), b = q.clone().addScaledVector(quer, s * br * 0.36); a.y -= 0.24; b.y -= 0.24; B.balken(M.eisen, a, b, 0.14, 0.2); }
  };
  const laufwandX = (fx, z0, z1, y0, y1, seite) => { const w = new Laufwand({ x: fx, z: z0 }, { x: fx, z: z1 }, { x: seite, z: 0 }, y0, y1); wandMarkieren(gruppe, w); laufwaende.push(w); return w; };
  const laufwandZ = (fz, x0, x1, y0, y1, seite) => { const w = new Laufwand({ x: x0, z: fz }, { x: x1, z: fz }, { x: 0, z: seite }, y0, y1); wandMarkieren(gruppe, w); laufwaende.push(w); return w; };
  // Anker an einem Kranarm: Arm von einem Turmpunkt (fest) über den Ankerpunkt hinaus, der Ring hängt an einer kurzen Stange
  const ausleger = (von, a) => {
    const k = a.clone(); k.y += 1.0; const w = von.clone(); w.y = Math.max(von.y, a.y + 0.6);
    const d = V().subVectors(k, w), l = d.length(), aus = k.clone().addScaledVector(d, 0.5 / Math.max(l, 0.1));
    B.balken(M.eisen, w, aus, 0.24, 0.3, { fase: 0.04 });
    const u = w.clone(); u.y -= Math.min(2.2, l * 0.4); B.balken(M.eisen, u, w.clone().addScaledVector(d, 0.55), 0.14, 0.14, { fase: 0.03 });
    B.balken(M.eisen, k, V(a.x, a.y + 0.58, a.z), 0.06, 0.06);
    B.kiste(M.eisen, k.x, k.z, 0.44, 0.44, k.y - 0.24, k.y + 0.24, { ohne: '', dreh: 0.78, fase: 0.06 });
    anker.push(a.clone()); return a;
  };
  // Gittermast aus der Tiefe mit kleiner Plattform oben (fest: 1,2 × 1,2 m)
  const mast = (x, z, top) => {
    fest(x, z, 1.2, 1.2, SOCKEL, top);
    const h = 0.52, P = (i, y) => V(x + [-h, h, h, -h][i % 4], y, z + [-h, -h, h, h][i % 4]);
    for (let i = 0; i < 4; i++) B.balken(M.eisen, P(i, -26), P(i, top - 0.2), 0.14);
    for (let y = -14, k = 0; y < top - 2; y += 2.4, k++) for (let i = 0; i < 4; i++) { B.balken(M.eisen, P(i, y), P(i + 1, y), 0.07); B.balken(M.eisen, P(i + (k % 2), y), P(i + 1 - (k % 2), y + 2.4), 0.06); }
    B.kiste(M.eisen, x, z, 1.36, 1.36, top - 0.24, top, { ohne: '', fase: 0.05 });
  };
  const schiene = (stuetzen, n = 40, o = {}) => { const s = new Schiene(kurve(stuetzen, n)); schieneBauen(gruppe, s, { bau: B, ...o }); schienen.push(s); return s; };
  const gold = (x, y, z) => sammel.push(V(x, y, z));
  // Sternlicht (geheimnisse.js): Ort und Name des Verstecks
  const stern = (x, y, z, name, bild = 'anker') => sterne.push({ p: V(x, y, z), name, bild });
  // Aufwind aus einem Schacht: Gitter im Boden (y), trägt bis bis hinauf; r = Radius
  const aufwind = (x, z, y, bis, r = 2) => {
    winde.push({ x, z, r, y0: y, y1: bis });
    B.rund(M.stein2, x, z, r + 0.34, r + 0.26, y, y + 0.1, { seiten: 16, ton: [0.6, 0.6, 0.6] });
    B.rund(M.eisen, x, z, r, r, y + 0.1, y + 0.13, { seiten: 16, ton: [0.26, 0.27, 0.32] });
    for (let i = -3; i <= 3; i++) { const u = i / 3.6 * r, l = Math.sqrt(r * r - u * u) * 2; B.kiste(M.metall, x + u, z, 0.12, l, y + 0.1, y + 0.17, { fase: 0.02 }); }
  };
  // Kleine Stube mit offener Tür nach (nx, nz), innen hohl und begehbar; dach = 'walm' | 'spitz' | 'haube'
  const stube = (x, z, b, t, y, h, nx, nz, { stoff = M.stein3, dach = 'walm', dachStoff = 'schiefer', hoehe = null } = {}) => {
    const w = 0.3, tuer = 1.7, th = 2.6, ton = H.tonwert(0.05);
    const wand = (cx, cz, bx, bz, y0, y1) => { fest(cx, cz, bx, bz, y0, y1); B.kiste(stoff, cx, cz, bx, bz, y0, y1, { ton, fase: 0.05, ohne: '' }); };
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const cx = x + ax * (b - w) / 2, cz = z + az * (t - w) / 2, lang = ax ? t - w * 2 : b;
      if (ax !== nx || az !== nz) { wand(cx, cz, ax ? w : lang, ax ? lang : w, y, y + h); continue; }
      const s = (lang - tuer) / 2;
      for (const v of [-1, 1]) { const u = v * (tuer + s) / 2; wand(cx + (ax ? 0 : u), cz + (ax ? u : 0), ax ? w : s, ax ? s : w, y, y + h); }
      wand(cx, cz, ax ? w : tuer, ax ? tuer : w, y + th, y + h);
      for (const v of [-1, 1]) { const u = v * (tuer / 2 + 0.1); B.kiste(M.holz, cx + (ax ? ax * 0.1 : u), cz + (ax ? u : az * 0.1), ax ? 0.3 : 0.2, ax ? 0.2 : 0.3, y, y + th + 0.2, { ohne: '' }); }
    }
    fest(x, z, b, t, y + h, y + h + 0.3); B.kiste(M.holz, x, z, b + 0.3, t + 0.3, y + h, y + h + 0.25, { ohne: '', fase: 0.05 });
    H.dach(x, z, b, t, y + h + 0.2, dach, M[dachStoff], { hoehe: hoehe ?? Math.min(b, t) * 0.55 });
    H.lichter.laterne(V(x, y + h - 0.5, z), 7, 1.1); B.kiste(M.glut, x, z, 0.26, 0.26, y + h - 0.7, y + h - 0.35, { ohne: '', fase: 0.05 });
  };
  return { fest, haus, kasten, steg, laufwandX, laufwandZ, ausleger, mast, schiene, gold, stern, aufwind, stube };
}
