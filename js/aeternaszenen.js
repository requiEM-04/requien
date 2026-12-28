// Szenen in Aeterna. aeterna.js reicht sie als szenen weiter, kampf.js ruft: bauen (beim Laden), bild (je Bild), ankunft, auf (eine Ader ist
// gekappt), ausblick (auf dem Altar gelandet), kommt (der Bruder fällt aus dem Herzen), tod (sein Ende und die Wahl).
// Regie-Blatt:
// - Der eine Moment: die dritte Erinnerung. Da steht einer aus Holz und trägt einen anderen auf den Armen, und man erkennt, wer wen trägt.
// - Die Ankunft beginnt unten im Dunkeln und steigt am Herzen hinauf ins Licht. Dass es schlägt, hört man, bevor man es sieht.
// - Am Ende wird nicht gekämpft: Er kniet, die Maske fällt, und das Spiel wartet, bis man sich entschieden hat.
// - Die Erinnerungen sind gewachsen, nicht erzählt: Figuren aus Holz, still, nur die Kamera bewegt sich.
import * as T from 'drei';
import { ABSPANN, NAMEN, SAETZE, SCHACHT } from './namen.js?v=r0.7';
import { Teile } from './bruder.js?v=r0.7';
import { endeMerken, standMerken } from './stand.js?v=r0.7';
import { WELT, toon } from './stoffe.js?v=r0.7';

const zuf = (a, b) => a + Math.random() * (b - a), klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = u => u * u * (3 - 2 * u), _a = new T.Vector3(), _n = new T.Vector3();

// ---------- Erinnerungen: je Säule zwei Figuren aus Holz im Riss hinter dem Knoten. [Haltung, quer, hoch, tief, Drehung, Kippen] ----------
const BILDER = [
  [['Sarg_sitzen', -1.05, -4.4, 1.5, 0.75, 0], ['Sarg_sitzen', 1.05, -4.4, 1.5, -0.75, 0]],          // zwei am Feuer
  [['Sarg_liegen', 0.2, -4.4, 2.7, 1.571, 0], ['Sarg_sitzen', -0.5, -4.4, 1, 0.1, 0]],                 // einer liegt, einer sitzt dahinter
  [[null, 0, -4.25, 1.4, 0, 0], ['Sarg_liegen', 0, -2.63, 2.03, 1.571, 0]],                          // einer trägt den anderen
];
// Einen Knochen so drehen, dass sein Kind in Richtung (x, y, z) der Figur liegt
function richten(f, name, kind, x, y, z) { const b = f.k(name), k = f.k(kind); f.huelle.updateWorldMatrix(true, true); const a = b.getWorldPosition(new T.Vector3()), d = k.getWorldPosition(new T.Vector3()).sub(a).normalize(), z_ = new T.Vector3(x, y, z).normalize().applyQuaternion(f.huelle.getWorldQuaternion(new T.Quaternion())), q = new T.Quaternion().setFromUnitVectors(d, z_).multiply(b.getWorldQuaternion(new T.Quaternion())); b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q)); }
export function bauen(K) {
  const holz = () => toon('rinde', { figur: true, ton: true }); K.adern = K.uebung.map(u => u.ader);
  K.bilder = K.uebung.map((u, i) => { const g = new T.Group(); g.position.copy(u.P(0, 0, 0)); g.rotation.y = u.gier; K.szene.add(g);
    for (const [n, x, y, z, gier, kipp] of BILDER[i]) { const f = K.held.klon({ zivil: true, stoff: holz }); f.huelle.position.set(x, y, z); f.huelle.rotation.set(kipp, gier, 0, 'YXZ'); f.huelle.scale.setScalar(1.5); g.add(f.huelle); if (n) f.auftreten(n, { dauer: 0 }); f.bild(0.016, n ? {} : { tempo: 0, amBoden: true, steigt: false }); f.bild(1, n ? {} : { tempo: 0, amBoden: true, steigt: false });
      if (!n) { for (const s of [-1, 1]) { const q = s > 0 ? 'L' : 'R'; richten(f, 'UpperArm' + q, 'LowerArm' + q, s * 0.35, -0.8, 0.5); richten(f, 'LowerArm' + q, 'Wrist' + q, s * -0.1, -0.05, 1); richten(f, 'Wrist' + q, 'Middle1' + q, s * -0.5, 0.25, 0.8); } richten(f, 'Neck', 'Head', 0, 0.85, 0.5); }
      f.starr = true; }
    return g; });
  // Der Bruder: was an ihm hängt (bruder.js), und wie er war (Ende b)
  const G = K.riesen.bruder, o = K.ort.herz.position; if (!G) return; K.teile = new Teile(K, G, { oben: [-5, 0, 5].map((x, i) => new T.Vector3(o.x + x, o.y - 13 - (i % 2) * 4, o.z + (i % 2 ? -3 : 3))), fleisch: K.ort.stoffe.fleisch });
  const f = K.held.klon({ zivil: true, stoff: q => toon(q === 'rost' ? 'leinen' : q, { figur: true, ton: true }) }); f.huelle.position.set(11.2, 0, 42.4); f.huelle.rotation.y = 0.75; K.szene.add(f.huelle); f.bild(0.016, { tempo: 0, amBoden: true, steigt: false }); K.bruderFigur = f.huelle; K.bruderKlon = f;
}

// ---------- je Bild ----------
export function bild(K, dt, fuss) {
  if (!(dt > 0)) return; const H = K.ort.herz, zu = K.uebung.filter(u => u.zustand === 'an').length;
  if (!K.endet) H.takt = K.phase === 'kampf' ? 1.05 : 1.3 + zu * 0.14; if (H.schlag < K.schlagAlt && K.anzeige && !K.regie?.leise) { const l = fuss.distanceTo(H.position); K.ton.herz(klemm(1.15 - l / 170, 0.15)); if (Math.random() < 0.8) for (const u of K.uebung) if (u.zustand === 'an') u.ader.beule(zuf(2.2, 3.2), zuf(0.5, 0.95), true); } K.schlagAlt = H.schlag;
  const offen = K.E.id === 'bruder' && !K.herzZu; H.auf.visible = offen; H.zu.visible = !offen; if (K.teile) { if (K.phase === 'weg' && K.teile.straenge.some(s => s.lose)) K.teile.heilen(); K.teile.bild(dt); if (!K.endet) K.bruderFigur.visible = false; else if (K.bruderFigur.visible) { K.bruderKlon.bild(dt, { tempo: 0, amBoden: true, steigt: false }); richten(K.bruderKlon, 'Neck', 'Head', 0.1, 0.85, -0.28); } }
  for (const [i, u] of K.uebung.entries()) { const an = u.zustand === 'an'; if (an && u.ader.lose) u.ader.heil(); K.bilder[i].visible = !an && u.p.distanceTo(fuss) < 70; }
}

// ---------- Ankunft ----------
export function ankunft(K) {
  const O = K.ort.ORTE.ankunft, a = O.p; K.anzeige.neu(); let titel = false; K.kam.gier = O.blick; K.kam.nick = 0.1;
  const ab = K.kam.sollAbstand, hinter = [a.x + 0.55, a.y + 1.95, a.z + ab], vorn = [a.x + 0.55, a.y + 14, a.z - 60];
  K.szeneAn([[0, [30, 2.2, 38], [2, 12, 0], 58], [4.6, [24, 7, 34], [0, 62, 0], 58], [4.62, [-52, 52, 40], [0, 84, -10], 50], [9, [-38, 70, 48], [0, 92, 0], 44], [9.02, [0, 84, 44], [0, 93, 0], 40], [13.2, [0, 90, 33], [0, 92, 0], 34],
    [13.22, [hinter[0], hinter[1] + 1.6, hinter[2] + 2.6], vorn, 54], [17.4, hinter, vorn, K.kam.grundSicht]], { welt: true, dauer: 17.4, skipAb: 0.5,
    bild: t => { const z = SCHACHT.find(v => t >= v[0] && t < v[1]); K.anzeige.untertitel(z?.[2] || ''); if (!titel && t > 13.7) { titel = true; K.anzeige.ort(NAMEN.aeterna, NAMEN.aeternaUnter); } },
    ende: () => { K.anzeige.untertitel(''); K.kam.gier = O.blick; K.kam.nick = 0.06; K.gesagt.aeterna = false; K.beginn(); } });
}

// ---------- Eine Ader ist gekappt: sie peitscht davon, das Herz stolpert, der Riss dahinter geht auf ----------
export function auf(K, z) {
  const i = K.uebung.findIndex(u => u.p === z.p), u = K.uebung[i], rest = K.uebung.filter(q => q.zustand === 'an').length, v = K.S.v, nr = 2 - rest, s = Math.sin(u.gier), c = Math.cos(u.gier);
  u.ader.kappen(0, _a.set(s * 26 + v.x * 0.3, 14, c * 26 + v.z * 0.3)); const p = u.p.clone(); K.blut.schwall(p, _n.set(s, 0.3, c), 1, 2.2); K.blut.strahl({ wo: w => w.copy(u.ader.ende), hin: w => w.set(zuf(-0.3, 0.3), -1, zuf(-0.3, 0.3)), m: 1.8, kraft: 0.9, dauer: 3.4, takt: 1.4 }); K.blut.strahl({ wo: w => w.copy(p), hin: w => w.set(s, 0.2, c), m: 1.3, kraft: 1, dauer: 2.2, takt: 1.7 }); K.ton.fleisch(1, 1.6); K.ton.droehnen(1.6); K.besudeln(0.35);
  K.bilder.forEach((g, k) => { g.visible = k === i; }); K.anzeige.still(); K.zeitlupe = null;
  // Die Reihenfolge der Bilder bleibt, egal welche Ader zuerst fällt
  const g = K.bilder[i], B = K.bilder[nr]; if (B !== g) { const t = g.children.splice(0), q = B.children.splice(0); for (const o of q) g.add(o); for (const o of t) B.add(o); } 
  const am = (a, h, b) => { const q = u.P(a, h, b); return [q.x, q.y, q.z]; }, F0 = K.S.fuss.clone(), S = SAETZE.aeterna.bilder[nr], lang = nr === 2 ? 8.6 : 6.4; let schlug = 0;
  K.szeneAn([[0, am(33, -7, 22), am(14, 7, 0), 66], [1.75, am(30, -9, 19), am(12, 2, 0), 60], [1.77, am(11.5, -2.2, nr === 1 ? 3.6 : -2.4), am(1.6, -3.3, 0), 40], [lang * 0.62, am(9, -2.7, nr === 1 ? 2 : -1.3), am(1.6, -3.4, 0), 34], [lang, am(7.6, -2.6, 0.2), am(1.6, nr === 2 ? -3 : -3.5, 0), 30]], { welt: true, dauer: lang, skipAb: 0.9,
    bild: t => { K.anzeige.untertitel(t > 2 && t < lang * 0.55 ? S[0] : t > lang * 0.58 ? S[1] : ''); if (!schlug && t > lang * 0.58) { schlug = 1; K.ton.herz(1); } },
    ende: () => { K.anzeige.untertitel(''); { const n = K.wohin, l = n ? Math.hypot(n.x - F0.x, n.z - F0.z) || 1 : 1; K.S.v.set(n ? (n.x - F0.x) / l * 13 : s * 9, 0, n ? (n.z - F0.z) / l * 13 : c * 9); } K.S.vy = 9; K.S.amBoden = false; K.S.schwebe = 0.9; K.haken.gas = 1; const n = K.wohin; if (n) { K.kam.gier = Math.atan2(-(n.x - F0.x), -(n.z - F0.z)); K.kam.nick = -0.04; } K.anzeige.zeile(rest ? 'Gekappt' : 'Alle drei sind gekappt', rest === 2 ? 'Zwei Adern füttern es noch' : rest ? 'Eine Ader füttert es noch' : 'Weiter zum Altar'); K.anzeige.sagen(NAMEN.alte, SAETZE.aeterna.auf[nr], 0.8); } });
}

// ---------- Auf dem Altar: Der Baum gibt nichts her, er schickt zwei noch einmal ----------
export function ausblick(K) {
  const S = K.S.fuss, G = K.trupp[0], y = K.ort.STEG; K.phase = 'ausblick'; K.anzeige.still(); K.gesagt.wieder = true; let da = false; const c = Math.cos(G.blick0), s = Math.sin(G.blick0), bei = (x, h, z) => [G.ort.x + (x * c + z * s) * G.mass, h * G.mass, G.ort.z + (-x * s + z * c) * G.mass];   // im Rahmen des Liegenden: der Kopf ist bei -16
  K.szeneAn([[0, [-6, y + 3, -90], [2, y + 1.6, -111], 46], [3.2, [-3, y + 2.4, -93], [1, y + 1.4, -111], 38], [3.22, [18, 60, -52], [0, 92, 0], 54], [7, [10, 66, -46], [0, 88, 0], 48], [7.02, bei(17, 4.6, -24), bei(0, 3, -13), 48], [10.6, bei(12.5, 3, -23), bei(0, 2.6, -15.5), 40]], { welt: true, dauer: 10.6, skipAb: 0.5,
    bild: t => { K.S.v.set(0, 0, 0); if (!da && t > 7.2) { da = true; K.ton.droehnen(2); } K.anzeige.untertitel(t > 0.4 && t < 3 ? SAETZE.aeterna.altar : t > 3.5 && t < 6.8 ? SAETZE.aeterna.herz : t > 7.3 ? SAETZE.aeterna.wieder : ''); },
    ende: () => { K.anzeige.untertitel(''); K.phase = 'weg'; K.weiter(); K.kam.gier = Math.atan2(-(G.ort.x - S.x), -(G.ort.z - S.z)); K.kam.nick = -0.12; K.anzeige.sagen(NAMEN.alte, SAETZE.wieder.beginn, 0.6); } });
}

// ---------- Das Herz reißt auf, und eine Hülle rutscht heraus, in der er schläft. Gibt wahr zurück, wenn die Szene läuft ----------
const REISST = 5.2, RUTSCHT = 1.7;
export function kommt(K) {
  if (K.E.id !== 'bruder') return false; const G = K.G, Q = K.teile, H = K.ort.herz, o = H.position, S = K.S.fuss, m = G.mass, netze = an => { for (const q of G.M.netze) q.visible = an; }; K.anzeige.still(); K.herzZu = true; netze(false); let i = 0;
  { const O = K.ort.ORTE.altar; K.S.zurueck(O.p, O.blick + Math.PI); }                                // danach steht man wieder auf dem Altar und muss zu ihm hin
  const L = [[0.3, () => K.ton.herz(1)], [1.7, () => K.ton.herz(1)], [2.6, () => K.ton.herz(0.7)], [4.2, () => { K.ton.herz(1); K.ton.knarren(0.9, 0.6); }],                    // es stolpert, dann nichts, dann einmal noch
    [REISST, () => { K.herzZu = false; K.ton.reissen(1); K.ton.fleisch(1, 2.4); K.ton.droehnen(2.2); K.ruettle(1.8); for (const y of [9, 0, -9]) K.blut.schwall(_a.set(o.x, o.y + y, o.z + 13), _n.set(zuf(-0.3, 0.3), -0.1, 1).normalize(), 1, 2.6); K.blut.strahl({ wo: v => v.set(o.x, o.y - 17, o.z + 4), hin: v => v.set(0, -1, 0.1), m: 2.6, kraft: 1, dauer: 6, takt: 1.2 }); }],
    [REISST + RUTSCHT, () => { netze(true); K.ton.wucht(); K.ton.platschen(1); K.ruettle(1.2); K.blut.schwall(_a.set(0, 10 * m, 4 * m), _n.set(0, -0.2, 1).normalize(), 1, 2.4); }]];
  K.szeneAn([[0, [15, o.y + 2, 46], [0, o.y, 0], 46], [REISST - 0.05, [8, o.y - 3, 36], [0, o.y, 0], 36], [REISST, [-26, o.y - 20, 62], [0, o.y - 6, 2], 56], [REISST + 0.9, [-26, o.y - 32, 66], [0, o.y - 26, 6], 58], [REISST + RUTSCHT + 0.4, [-26, 18, 74], [0, 40, 8], 60], [10.6, [-14, 9, 58], [0, 38, 8], 52]], { welt: true, dauer: 10.6, skipAb: 0.5,
    bild: t => { while (i < L.length && t >= L[i][0]) L[i++][1](); const u = klemm((t - REISST) / RUTSCHT), f = 1 - u * u; Q.hoch = 52 * f; Q.gross = 0.5 + 0.5 * weich(u); K.anzeige.untertitel(t > 0.4 && t < 4 ? SAETZE.bruder.takt : t > 7.6 && t < 10.4 ? SAETZE.bruder.haengt : ''); },
    ende: () => { K.herzZu = false; Q.hoch = 0; Q.gross = 1; netze(true); K.anzeige.untertitel(''); K.haken.gas = 1; K.kam.gier = Math.atan2(-(G.ort.x - S.x), -(G.ort.z - S.z)); K.kam.nick = -0.06; K.beginn(); } });
  return true;
}

// ---------- Der letzte Schnitt: er fällt auf die Knie und wartet. Dann muss man sich entscheiden ----------
const KNIE = 1.5;
export function tod(K, nah, zeit) {
  if (K.E.id !== 'bruder') return false; const G = K.G, M = G.M, m = G.mass, c = M.daten('Kniet'), maske = KNIE + c.maske, augen = KNIE + c.augen, lang = augen + 3.2; let da = false, ab = false, gefragt = false;
  const knien = () => { if (da) return; da = true; K.bewohner.leer(); G.p.set(0, 0, 0); G.gier = 0; K.regie?.p.set(0, 0, 0); if (K.regie) K.regie.g = 0; K.S.zurueck(new T.Vector3(2, 0, 21 * m), 0); K.S.lenker = () => { K.S.v.set(0, 0, 0); K.S.tempoEcht = 0; return 0; }; for (const n of G.paar) { if (!K.teile.ab(n)) K.teile.kappen(n); G.zone(n).setzen('zerschlagen'); } M.mundAuf(true); K.zeitlupe = null; G.zeige('Kniet', { neu: true, blende: 0.3, beiEnde: () => G.zeige('Kniet_halt', { blende: 0.2 }) }); K.ton.knarren(1.6, 0.5); };
  const fragen = () => { if (gefragt) return; gefragt = true; knien(); K.anzeige.untertitel(''); K.anzeige.wahl(NAMEN.bruder, SAETZE.bruder.wahl, SAETZE.ende.a.knopf, SAETZE.ende.b.knopf, n => schluss(K, n, zeit)); };
  // Zwischen die Augen. Unter dem Haar liegt alles im Schatten: der wird heller, sobald die Maske fällt
  const auge = v => M.punkt('Auge_L', v).lerp(M.punkt('Auge_R', _n), 0.5).add(_n.set(0, -0.9 * m, 0)); K.schattenAlt ||= WELT.tonSchatten.value.clone();
  K.szeneAn([...nah.map(([t, a, z, f]) => [t, a.map(q => q * m), z.map(q => q * m), f]), [KNIE + 0.02, [6, 2.5, 26 * m], [0, 12 * m, 4 * m], 64], [KNIE + 4.8, [5, 2.1, 25 * m], [0, 6.6 * m, 9 * m], 50], [KNIE + 4.82, [6 * m, 4.4 * m, 21 * m], [0, 8 * m, 11 * m], 46, auge], [maske + 1.6, [3 * m, 4.2 * m, 19.5 * m], [0, 7 * m, 11 * m], 46, auge], [lang, [-0.8 * m, 4.2 * m, 18.6 * m], [0, 7 * m, 11 * m], 44, auge], [lang + 1e6, [-0.8 * m, 4.2 * m, 18.6 * m], [0, 7 * m, 11 * m], 44, auge]], { dauer: 1e9, skipAb: 1e9, still: false,
    bild: t => { WELT.tonSchatten.value.copy(K.schattenAlt).multiplyScalar(1 + weich(klemm((t - maske) / 2.5))); if (t > KNIE) knien(); if (!ab && t > maske + 1.1) { ab = true; K.ton.wucht(); K.ton.atem(1); } if (t > lang) fragen(); else K.anzeige.untertitel(t > KNIE + 0.6 && t < KNIE + 4.6 ? SAETZE.bruder.kniet : t > augen + 0.4 ? SAETZE.bruder.gesicht : ''); }, ende: () => {} });
  return true;
}

// ---------- Zwei Enden: a = Aeterna fällen, b = seinen Platz nehmen ----------
function schluss(K, n, zeit) {
  K.immer = false; K.eingabe.fangen();                                                            // die Tafel hatte die Eingabe gelöst
  const G = K.G, m = G.mass, H = K.ort.herz, o = H.position, E = SAETZE.ende[n], S = E.saetze, AB = 7, T1 = 17.6, T2 = T1 + 24; endeMerken(n); standMerken(K.etappe + 1); let i = 0, rollt = false, fertig = false; const ab = []; K.endet = n;
  const faellt = () => { G.zeige('Tod', { neu: true, blende: 0.5 }); K.ton.knarren(2, 0.4); };
  const L = n === 'a' ? [
    [0.2, faellt], [2.4, () => K.ton.herz(1)], [4.7, () => K.ton.herz(0.6)], [8.8, () => { K.ton.herz(0.25); H.takt = 1e9; K.ton.erloest(); }], [10.2, () => { for (const u of K.uebung) if (!u.ader.lose) { u.ader.kappen(0, _a.set(zuf(-8, 8), 4, zuf(-8, 8))); ab.push(u.ader); } K.ton.droehnen(2.4); }],
  ] : [
    [0.2, () => { faellt(); K.ton.atem(1); }], [AB, () => K.S.zurueck(new T.Vector3(o.x, o.y - 12.4, o.z + 14.2), Math.PI)], [AB + 2, () => { K.herzZu = true; K.heldWeg = true; K.ton.fleisch(1, 2); K.ton.knarren(1.4, 0.6); }], [AB + 3.4, () => { K.ton.herz(1); H.takt = 1.5; }],
  ];
  const auge = v => G.M.punkt('Auge_L', v).lerp(G.M.punkt('Auge_R', _n), 0.5).add(_n.set(0, -0.6 * m, 0)), liegt = [[0, [-0.8 * m, 4.2 * m, 18.6 * m], [0, 7 * m, 11 * m], 44, auge], [3.4, [0.6 * m, 3.6 * m, 19.4 * m], [0, 6 * m, 11 * m], 46, auge], [3.42, [6.4 * m, 1.4 * m, 19.6 * m], [-1 * m, 4.2 * m, 9 * m], 54], [AB - 0.02, [6 * m, 1.2 * m, 19 * m], [-1.6 * m, 2.6 * m, 9 * m], 48]];
  const bahn = n === 'a'
    ? [...liegt, [AB, [13, o.y - 8, 42], [0, o.y - 1, 0], 46], [AB + 4.6, [19, o.y - 18, 62], [0, o.y - 4, 0], 48], [AB + 4.62, [34, 5, 66], [0, 26, 0], 58], [T1, [30, 12, 62], [0, 62, 0], 58], [T2, [10, 58, 50], [0, 180, -20], 60]]
    : [...liegt, [AB, [3, o.y - 10.4, 22.5], [0, o.y - 11, 13], 42], [AB + 1.98, [5.5, o.y - 8.6, 31], [0, o.y - 9.6, 13], 46], [AB + 2, [9, o.y + 1, 38], [0, o.y, 0], 46], [AB + 4.6, [14, o.y + 3, 43], [0, o.y, 0], 46], [AB + 4.62, [13.2, 1.3, 47], [8, 0.9, 38], 42], [T1 - 1, [12.7, 1.35, 46.2], [8, 0.95, 38], 40], [T2, [26, 30, 74], [0, o.y, 0], 50]];
  K.szeneAn(bahn, { welt: true, dauer: 1e9, skipAb: 1e9, still: false,
    bild: t => {
      while (i < L.length && t >= L[i][0]) L[i++][1](); if (n === 'a' && t > 8.8) H.scale.setScalar(1 - 0.12 * klemm((t - 8.8) / 5)); K.bruderFigur.visible = n === 'b' && t > AB + 4.6;
      const s = S.find(q => t >= q[0] && t < q[1]); K.anzeige.untertitel(s?.[2] || ''); if (!rollt && t > T1) { rollt = true; K.anzeige.abspann(ABSPANN); }
      if (!fertig && (t > T2 + 2.5 || (rollt && t > T1 + 3 && K.tippt))) { fertig = true; K.anzeige.abspannAus(); K.phase = 'ende'; K.anzeige.sieg(zeit, E.satz, E.titel); } K.tippt = K.tipp; K.tipp = false;
    }, ende: () => { K.heldWeg = false; K.bruderFigur.visible = false; WELT.tonSchatten.value.copy(K.schattenAlt); H.scale.setScalar(1); for (const a of ab) a.heil(); } });
}
