// Szenen und Särge der Stadt der Vesper. kampf.js ruft: menschenBauen (beim Laden), stadtBild (je Bild), ankunft, sargAuf, kanzelBlick.
// Regie-Blatt:
// - Der eine Moment: der erste Sarg. Man schlägt ihn auf wie eine Übungsmaske, und darin ringt jemand nach Luft. Kein Ton außer dem Atem.
// - Die Ankunft zeigt nur Lichter und Größe, das Klopfen kommt, bevor man weiß, woher.
// - Beim zweiten und dritten Sarg bleibt das Spiel im Flug, der Mensch sitzt schon, wenn man zurückschaut.
import * as T from 'drei';
import { NAMEN, SAETZE, ANKUNFT } from './namen.js?v=r0.3';
import { PALETTE } from './farben.js?v=r0.3';
import { toon } from './stoffe.js?v=r0.3';

const zuf = (a, b) => a + Math.random() * (b - a), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), farbe = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const F = { holz: farbe(PALETTE.holz[0]), staub: farbe(PALETTE.staub[0]) }, _a = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler();

// ---------- Menschen in den Särgen ----------
const KLEID = [{ rost: 'hell', leinen: 'leinen', kohle: 'stein3' }, { rost: 'stein3', leinen: 'hell', kohle: 'holz' }, { rost: 'leinen', leinen: 'stein3', kohle: 'hell' }];
export function menschenBauen(K) {
  K.fliegt = []; K.klopfT = 1;
  K.menschen = K.uebung.map((u, i) => {
    const f = K.held.klon({ zivil: true, stoff: rolle => toon(KLEID[i % 3][rolle] || rolle, { figur: true, ton: true }) });
    f.huelle.position.copy(u.liegt); f.huelle.rotation.y = u.gier + Math.PI / 2; K.szene.add(f.huelle);
    const m = { f, u, t: 0, auf: false }; haltung(m, 0.016); return m;
  });
  for (const u of K.uebung) { u.ruheP = u.netz.position.clone(); u.ruheQ = u.netz.quaternion.clone(); }
}
// Liegen, hochfahren, sitzen: die Clips gehören zur Figur (schnitter.glb)
function haltung(m, dt) {
  const { f } = m; m.t += dt; let c, t;
  if (!m.auf) { c = f.clips.get('Sarg_liegen'); t = c ? m.t % c.dauer : 0; }
  else { c = f.clips.get('Sarg_auf'); t = m.t; if (!c || t >= c.dauer) { t -= c?.dauer || 0; c = f.clips.get('Sarg_sitzen'); if (c) t %= c.dauer; } }
  if (!c) { f.huelle.visible = false; return; }
  const h = f.ziel.leeren().dazu(c, t, 1).fertig(); for (let i = 0; i < f.knochen.length; i++) f.knochen[i].quaternion.fromArray(h.q, i * 4); f.knochen[f.index.get('Body')].position.fromArray(h.p); f.tuch.bild(dt, {});
}

// ---------- je Bild ----------
export function stadtBild(K, dt, fuss) {
  if (!(dt > 0)) return;
  let nah = 1e9; for (const [i, u] of K.uebung.entries()) {
    const m = K.menschen[i], l = u.p.distanceTo(fuss), zu = u.zustand === 'an'; if (zu && m.auf) { m.auf = false; m.t = 0; } if (!zu && !m.auf) { m.auf = true; m.t = 9; }
    m.f.huelle.visible = l < 80 && !zu || !!K.regie && l < 80; if (m.f.huelle.visible) haltung(m, dt);
    // geschlossen: drei Schläge, Pause. Der Deckel hebt sich dabei einen Fingerbreit
    if (zu) { nah = Math.min(nah, l); const t = (K.zeitT + i * 1.3) % 3.4, s = [0, 0.26, 0.5].reduce((a, b) => a + (t > b && t < b + 0.16 ? Math.sin((t - b) / 0.16 * Math.PI) : 0), 0); u.netz.position.copy(u.ruheP); u.netz.position.y += s * 0.09; u.netz.quaternion.copy(u.ruheQ).multiply(_q.setFromEuler(_e.set(s * 0.03, 0, s * 0.02))); if (s > 0 && !u.schlug) { const n = klemm(1.25 - l / 95); if (n > 0 && !K.regie) K.ton.klopfen(n); } u.schlug = s > 0; }
  }
  for (let i = K.fliegt.length - 1; i >= 0; i--) { const d = K.fliegt[i], n = d.u.netz; d.t += dt; d.v.y -= 15 * dt; n.position.addScaledVector(d.v, dt); n.quaternion.premultiply(_q.setFromEuler(_e.set(d.w.x * dt, d.w.y * dt, d.w.z * dt))); if (d.t > 4.5 || d.u.zustand === 'an') { K.fliegt.splice(i, 1); if (d.u.zustand !== 'an') n.visible = false; } }
}

// ---------- Ankunft ----------
export function ankunft(K) {
  const O = K.ort.ORTE.ankunft, a = O.p; K.anzeige.neu(); let titel = false, schlag = 0; K.kam.gier = O.blick; K.kam.nick = -0.08;
  const s = Math.sin(O.blick), c = Math.cos(O.blick), ab = K.kam.sollAbstand, cn = Math.cos(0.08), hinter = [a.x + s * cn * ab + c * 0.55, a.y + 1.95 + Math.sin(0.08) * ab, a.z + c * cn * ab - s * 0.55], vorn = [hinter[0] - s * 40, hinter[1] - 40 * Math.tan(0.08), hinter[2] - c * 40], u = K.uebung[0], U = u.p, sg = Math.sin(u.gier), cg = Math.cos(u.gier), am = (q, h, v) => [U.x + q * cg + v * sg, U.y + h, U.z - q * sg + v * cg];
  K.szeneAn([[0, [30, 96, 118], [0, 40, -120], 52], [4.7, [16, 74, 74], [0, 44, -120], 46], [4.72, [64, 40, 28], [74, 47, 9], 50], [9.1, [58, 58, 34], [74, 60, 9], 46],
    [9.12, am(9, 3.4, 9), am(0, 0.4, 0), 44], [13.2, am(5.4, 1.9, 5.4), am(0, 0.1, 0), 38],
    [13.22, [hinter[0] + s * 3.4, hinter[1] + 1.4, hinter[2] + c * 3.4], vorn, 50], [17.6, hinter, vorn, K.kam.grundSicht]], { welt: true, dauer: 17.6, skipAb: 0.5,
    bild: t => {
      const z = ANKUNFT.find(v => t >= v[0] && t < v[1]); K.anzeige.untertitel(z?.[2] || ''); if (!titel && t > 13.6) { titel = true; K.anzeige.ort(NAMEN.stadt, NAMEN.stadtUnter); }
      for (const k of [9.7, 9.96, 10.2, 11.9, 12.16, 12.4]) if (t >= k && schlag < k) { schlag = k; K.ton.klopfen(1); K.ruettle(0.12); }
    },
    ende: () => { K.anzeige.untertitel(''); K.kam.gier = O.blick; K.kam.nick = -0.08; K.gesagt.stadt = false; K.beginn(); } });
}

// ---------- Ein Sarg ist auf ----------
export function sargAuf(K, z) {
  const i = K.uebung.findIndex(u => u.p === z.p), u = K.uebung[i], m = K.menschen[i], rest = K.uebung.filter(q => q.zustand === 'an').length, erster = !K.gesagt.wende, v = K.S.v, sg = Math.sin(u.gier), cg = Math.cos(u.gier);
  // der Deckel fliegt hinaus, der Mensch fährt hoch
  u.netz.visible = true; K.fliegt.push({ u, t: 0, v: new T.Vector3(sg * 7 + v.x * 0.15, 9, cg * 7 + v.z * 0.15), w: new T.Vector3(zuf(-3, 3), zuf(-2, 2), zuf(4, 7)) }); m.auf = true; m.t = 0;
  const p = u.liegt; for (let k = 0; k < 22; k++) K.fx.keil(p.x + zuf(-1.4, 1.4), p.y + 0.7, p.z + zuf(-0.8, 0.8), zuf(-4, 4) + sg * 4, zuf(3, 10), zuf(-4, 4) + cg * 4, zuf(0.06, 0.16), zuf(0.3, 0.9), zuf(0.8, 1.6), { f: F.holz, glut: 0, g: 18, zieh: 0.5 }); for (let k = 0; k < 9; k++) K.fx.ballen(p.x + zuf(-1.5, 1.5), p.y + 0.5, p.z + zuf(-0.6, 0.6), zuf(-1, 1), zuf(0.6, 2), zuf(-1, 1), zuf(0.4, 0.9), zuf(1.2, 2.2), { a: 0.35, f: F.staub, wachs: 2 });
  if (!erster) { K.ton.atem(0.8); K.anzeige.zeile(rest ? 'Noch ein Mensch' : 'Alle drei leben', rest ? 'Einer klopft noch' : 'Weiter zur Kanzel'); K.anzeige.sagen(NAMEN.alte, SAETZE.stadt.auf[rest ? 1 : 2], 1); return; }
  K.gesagt.wende = true; K.anzeige.still(); K.zeitlupe = null; m.t = -0.9;
  const am = (q, h, w) => [p.x + q * cg + w * sg, p.y + h, p.z - q * sg + w * cg], F0 = K.S.fuss.clone(), V0 = v.clone(); let a = 0;
  K.szeneAn([[0, am(3.6, 3.6, 6.4), am(0, 0.6, 0), 46], [1.1, am(3.0, 2.8, 5.2), am(-0.3, 0.6, 0), 40], [4.4, am(1.1, 1.75, 3.3), am(-0.9, 0.95, 0), 32], [4.42, am(-4.6, 2.1, 3.2), am(0, 0.8, 0), 38], [7.6, am(-6.6, 3.6, 6.8), am(0.6, 0.6, 0), 46]], { welt: true, dauer: 7.6, skipAb: 0.9,
    bild: t => { K.anzeige.untertitel(t > 2.1 && t < 3.9 ? SAETZE.stadt.luft : t > 4.7 ? SAETZE.stadt.wende : ''); if (!a && t > 0.8) { a = 1; K.ton.atem(1); } if (a === 1 && t > 3) { a = 2; K.ton.atem(0.7); } if (a === 2 && t > 4.6) { a = 3; K.ton.herz(); } },
    ende: () => { K.anzeige.untertitel(''); K.S.v.copy(V0); K.S.vy = 9; K.S.amBoden = false; K.S.schwebe = 0.9; K.haken.gas = 1; const n = K.wohin; if (n) { K.kam.gier = Math.atan2(-(n.x - F0.x), -(n.z - F0.z)); K.kam.nick = -0.06; } K.anzeige.zeile('Er lebt', rest ? 'Zwei klopfen noch' : ''); if (rest) K.anzeige.sagen(NAMEN.alte, SAETZE.stadt.auf[0], 0.8); } });
}

// ---------- Von der Kanzel hinunter in den Westhof ----------
export function kanzelBlick(K) {
  const S = K.S.fuss, [G, H] = K.trupp, p = K.ort.ORTE.kanzel.p, y = K.ort.STEG, mx = (G.ort.x + H.ort.x) / 2, mz = (G.ort.z + H.ort.z) / 2, x = mx - p.x, z = mz - p.z, l = Math.hypot(x, z), ux = x / l, uz = z / l;
  K.phase = 'ausblick'; K.anzeige.still(); K.gesagt.zwei = true; const g = G.gier, cg = Math.cos(g), sg = Math.sin(g), bei = (a, h, b) => [mx + a * cg + b * sg, h, mz - a * sg + b * cg];
  K.szeneAn([[0, [S.x - ux * 7 + uz * 2, Math.max(S.y, y) + 3.4, S.z - uz * 7 - ux * 2], [mx, 14, mz], 52], [1.7, [S.x - ux * 4 + uz * 2, Math.max(S.y, y) + 2.8, S.z - uz * 4 - ux * 2], [mx, 7, mz], 40], [1.72, bei(-25, 13, 17), bei(0, 2, -8), 48], [5.6, bei(-15, 9, 14), bei(1, 2, -10), 42]], { welt: true, dauer: 5.6, skipAb: 0.5,
    bild: t => K.anzeige.untertitel(t > 0.5 ? SAETZE.stadt.ausblick : ''),
    ende: () => { K.anzeige.untertitel(''); K.phase = 'weg'; K.weiter(); K.kam.gier = Math.atan2(-(mx - S.x), -(mz - S.z)); K.kam.nick = -0.12; K.anzeige.sagen(NAMEN.alte, SAETZE.zwei.beginn, 0.6); } });
}
