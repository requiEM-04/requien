// Der Ablauf des Spiels: welche Etappe in welcher Welt spielt, wer dort wartet und wo man beginnt. Ohne drei.js, damit das Menü
// und start.js ihn vor dem Laden lesen können. Neue Etappen hinten anhängen: der Spielstand (stand.js) zählt die Plätze dieser Liste.
import { standLesen } from './stand.js?v=r0.7';

// start = Haltepunkt (ORTE der Welt), gegner = wer dort wartet (GEGNER unten, auch mehrere zugleich), wach = ab diesem Abstand erwacht
// er, flug = Höhe, auf der die Seile einen mit Fingern und Controller tragen (etwa Nackenhöhe), decke = darüber wird jeder Aufstieg
// müde, leute = so viele Bewohner sind am Boden, wenn er erwacht (bewohner.js), uebung = hier werden Ziele zerschlagen (Masken, Särge), bis der Weg weitergeht, boss = großer Tod und Schlusstafel
export const ETAPPEN = [
  { id: 'weg', welt: 'wald', start: 'siedlung', uebung: true },
  { id: 'schmal', welt: 'wald', start: 'ausguck', gegner: ['schmal'], wach: 58, flug: 15, leute: 7 },
  { id: 'vier', welt: 'wald', start: 'hochsitz', gegner: ['vier'], wach: 54, flug: 12, leute: 8 },
  { id: 'weide', welt: 'wald', start: 'ausguck', gegner: ['weide'], wach: 50, flug: 22, leute: 8 },
  { id: 'hoch', welt: 'wald', start: 'hochsitz', gegner: ['hoch'], wach: 74, flug: 58, leute: 8 },
  { id: 'omen', welt: 'wald', start: 'ausguck', gegner: ['omen'], wach: 64, flug: 36, leute: 10, boss: true },
  { id: 'stadt', welt: 'stadt', start: 'ankunft', uebung: true },
  { id: 'zwei', welt: 'stadt', start: 'kanzel', gegner: ['zwei1', 'zwei2'], wach: 64, flug: 17, leute: 10 },
  { id: 'prior', welt: 'stadt', start: 'kanzel', gegner: ['prior'], wach: 78, flug: 46, leute: 10, decke: 78, boss: true },
  { id: 'naht', welt: 'naht', start: 'ankunft', uebung: true },
  { id: 'zehnt', welt: 'naht', start: 'waage', gegner: ['zehnt1', 'zehnt2'], wach: 74, flug: 20, leute: 12 },
  { id: 'amme', welt: 'naht', start: 'waage', gegner: ['amme'], wach: 68, flug: 48, decke: 84, leute: 7, boss: true },
  { id: 'aeterna', welt: 'aeterna', start: 'ankunft', uebung: true },
  { id: 'wieder', welt: 'aeterna', start: 'altar', gegner: ['wieder1', 'wieder2'], wach: 74, flug: 30, leute: 9 },
  { id: 'bruder', welt: 'aeterna', start: 'altar', gegner: ['bruder'], wach: 78, flug: 58, decke: 100, leute: 8, boss: true },
];
export const LETZTE = ETAPPEN.length - 1;
// hoch = Höhe in m (Modell: 26, 11, 9 m), dreh = Grad je Sekunde, tempo = Trägheit der Bewegungen: größer heißt langsamer,
// art = Modell (sonst wie der Name), ab = Versatz vom Ort in m
export const GEGNER = {
  schmal: { ort: 'west', blick: 1.3, hoch: 20, modell: 11, kerben: 1, tempo: 0.68, dreh: 22, pause: [2, 3.2], raum: 24, angriffe: ['Wischen_L', 'Wischen_R'], leicht: true },
  vier: { ort: 'ost', blick: -0.9, hoch: 16, modell: 9, kerben: 2, tempo: 0.74, dreh: 30, pause: [1.7, 2.7], raum: 29, angriffe: ['Sprung', 'Wischen_L', 'Wischen_R'] },
  // weide: Nacken nur offen, solange sich der Schleier hebt (riese.js, offen). hoch: Hals offen nach oben, darum nur von oben (vonOben). hoch/modell gilt hier bis zum Scheitel bzw. für 26 Einheiten Modell
  weide: { ort: 'nordwest', blick: 0.7, hoch: 30, modell: 18.72, kerben: 2, tempo: 0.78, dreh: 24, pause: [1.2, 2.2], raum: 20, angriffe: ['Droehnen', 'Schlag_Boden', 'Wischen_L', 'Wischen_R'] },
  hoch: { ort: 'nordost', blick: -0.7, knie: true, vonOben: true, hoch: 41, modell: 22.6, kerben: 2, tempo: 0.74, dreh: 22, pause: [1.4, 2.4], raum: 24 },
  omen: { ort: 'mitte', blick: 0, knie: true, hoch: 48, modell: 26, kerben: 3, tempo: 0.76, dreh: 24, pause: [1.1, 1.9], raum: 54 },
  // Die Zwillinge: zwei Novizen zugleich. Nur einer holt aus, der andere stellt sich dazu
  zwei1: { art: 'schmal', ort: 'west', ab: [6, -9], blick: 1.15, hoch: 23, modell: 11, kerben: 1, tempo: 0.72, dreh: 23, pause: [1.6, 2.6], raum: 22, angriffe: ['Wischen_L', 'Wischen_R'] },
  zwei2: { art: 'schmal', ort: 'west', ab: [-4, 10], blick: 1.35, hoch: 20.5, modell: 11, kerben: 2, tempo: 0.68, dreh: 25, pause: [1.8, 2.8], raum: 22, angriffe: ['Wischen_L', 'Wischen_R'] },
  // Der Prior: masken = zwei Gesichter am Hinterkopf statt der Knie (gegner.js)
  prior: { ort: 'mitte', blick: 0, masken: true, hoch: 60, modell: 26, kerben: 3, tempo: 0.74, dreh: 20, pause: [1.3, 2.2], raum: 40 },
  // Fütterung an der Naht: ein großer Büßer und ein Novize kommen zugleich zum Trog
  zehnt1: { art: 'vier', ort: 'west', blick: 2.7, hoch: 20, modell: 9, kerben: 2, tempo: 0.74, dreh: 27, pause: [1.7, 2.7], raum: 29, angriffe: ['Sprung', 'Wischen_L', 'Wischen_R'] },
  zehnt2: { art: 'schmal', ort: 'ost', blick: 3.5, hoch: 26, modell: 11, kerben: 2, tempo: 0.7, dreh: 23, pause: [1.7, 2.7], raum: 24, angriffe: ['Wischen_L', 'Wischen_R'] },
  // Aeterna: Omen und der Novize sind noch einmal aufgestanden
  wieder1: { art: 'omen', ort: 'west', blick: 2.6, knie: true, hoch: 44, modell: 26, kerben: 2, tempo: 0.76, dreh: 24, pause: [1.5, 2.5], raum: 30 },
  wieder2: { art: 'schmal', ort: 'ost', blick: 3.5, hoch: 24, modell: 11, kerben: 1, tempo: 0.68, dreh: 23, pause: [1.7, 2.7], raum: 26, angriffe: ['Wischen_L', 'Wischen_R'] },
  // Der Bruder: straenge = drei Stränge halten ihn, jeder ist ein Weg zum Nacken (gegner.js, bruder.js)
  bruder: { ort: 'mitte', blick: 0, straenge: true, spaeter: true, hoch: 64, modell: 25.4, kerben: 4, tempo: 0.72, dreh: 20, pause: [1.2, 2.1], raum: 38 },
  // Die Amme: gelenke = greift in die Wand, das Handgelenk ist der Weg zum Nacken (gegner.js). spaeter = vorher ist sie nicht zu sehen
  amme: { ort: 'amme', blick: Math.PI, gelenke: true, spaeter: true, hoch: 62, modell: 26, kerben: 3, tempo: 0.72, dreh: 20, pause: [1.8, 2.8], raum: 116 },
};
export const platz = id => ETAPPEN.findIndex(e => e.id === id);
// Womit es losgeht: ?etappe=<id oder Nummer>, sonst die Wahl aus dem Menü (neu = von vorn, k5 = Kapitel an Platz 5), sonst der Spielstand
export function ersteEtappe() {
  const q = new URLSearchParams(location.search).get('etappe'); if (q != null) return Math.max(0, Math.min(LETZTE, platz(q) >= 0 ? platz(q) : +q || 0));
  const w = window.__start || ''; return w === 'neu' ? 0 : Math.min(LETZTE, /^k\d+$/.test(w) ? +w.slice(1) : standLesen());
}
