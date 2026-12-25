// Ausgang für alle Effekt-Töne (aus Ashveil übernommen): Haupt-Regler, Aus-Schalter, Raumhall und Schutz-Begrenzer (−1,5 dB).
// Gebaute Töne (bewegungston.js) hängen an ausgang().gebaut. Der Browser gibt Töne erst nach dem ersten Klick oder Tastendruck frei.
let ac = null, haupt = null, gebaut = null, rauschen = null, an = true, laut = 0.5, stark = false, komp = null, nach = null, grenze = null, ende = null, hallG = null;

function aufbauen() {
  if (ac) return ac;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { ac = new AC(); } catch { return null; }
  // Begrenzer am Ende: viele Töne auf einmal (Explosion, mehrere Würfel) übersteuern nicht.
  // Kräftig (neues Spiel, stark): danach Nachverstärkung und ein zweiter, schneller Begrenzer, damit es auch auf kleinen
  // Boxen laut ankommt. Früher weiches tanh-Sättigen: klang verzerrt („mikrowellenartig“, Rückmeldung 09.12.), jetzt sauber.
  komp = ac.createDynamicsCompressor(); nach = ac.createGain(); grenze = ac.createDynamicsCompressor(); ende = ac.createGain();
  haupt = ac.createGain(); haupt.gain.value = pegel();
  // Gebaute Bewegungs-Töne (bewegungston.js) laufen über einen eigenen Regler in den Haupt-Regler: ihre Pegel
  // stammen aus der alten Kette (+20,6 dB Kleinsignal) und werden in der linearen Kette um GEBAUT_G angehoben, damit sie zu den
  // Schritt- und Landungs-Dateien im gleichen Abstand bleiben wie vorher (gemessen 10.12.: +15 dB)
  gebaut = ac.createGain(); gebaut.connect(haupt);
  haupt.connect(komp); komp.connect(nach); grenze.connect(ende); ende.connect(ac.destination);
  // Raumhall (nur kräftig, neues Spiel; Rückmeldung 10.12.: Töne sollen ausklingen, nicht abbrechen): kurzer, dunkler
  // Nachhall, selbst erzeugt, parallel zum trockenen Ton
  try {
    const sr = ac.sampleRate, n = Math.floor(sr * 1.3), ir = ac.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, a = 0.25 + 0.7 * Math.min(1, t / 0.6); lp += (Math.random() * 2 - 1 - lp) * (1 - a); d[i] = lp * Math.exp(-t / 0.3) * Math.min(1, t / 0.01); } }
    const hall = ac.createConvolver(); hall.buffer = ir;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160;
    const vor = ac.createDelay(0.1); vor.delayTime.value = 0.018;
    hallG = ac.createGain(); hallG.gain.value = 0;
    haupt.connect(hp).connect(vor).connect(hall).connect(hallG).connect(komp);
  } catch { hallG = null; }
  kette();
  const n = Math.floor(ac.sampleRate * 1.2), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  rauschen = b;
  return ac;
}
// Kräftig (neues Spiel): bei 80 % spielt jede Datei genau so laut wie in der Hörprobe (× Pegel aus der LISTE), bei 100 % +3 dB.
// Bis n0.72 stand hier × 3,2 mit Kompressor und Nachverstärkung: Messung 10.12. im Spiel +20,6 dB Kleinsignal, alles klebte am
// Begrenzer (Ulti und Hieb fast gleich laut, Ausklang und Hall +17 dB, Übersteuern, Bass-Klirr), deshalb jetzt linear.
const STARK_G = 1 / Math.pow(0.8, 1.5);
// Chromes Begrenzer hebt alles um (1/Vollausschlag-Verstärkung)^0,6 an; −1,5 dB, 20:1 → +0,86 dB, hier wieder abgezogen
const GEBAUT_G = Math.pow(10, 15 / 20);
const GRENZE_AUSGLEICH = Math.pow(10, -0.6 * (1.5 - 1.5 / 20) / 20);
const pegel = () => stark ? Math.pow(Math.max(0, Math.min(1, laut)), 1.5) * STARK_G : Math.pow(Math.max(0, Math.min(1, laut)), 1.7) * 1.1;
function kette() {
  if (!komp) return;
  // kräftig: Kompressor neutral (Verhältnis 1, keine Nachverstärkung), nur der Sicherheits-Begrenzer greift, wenn viele laute Töne
  // zusammenkommen. ende hebt Chromes automatische Nachverstärkung des Begrenzers wieder auf (Kleinsignal genau 1).
  const [th, kn, ra, at, re] = stark ? [0, 0, 1, 0.003, 0.25] : [-16, 10, 6, 0.002, 0.2];
  komp.threshold.value = th; komp.knee.value = kn; komp.ratio.value = ra; komp.attack.value = at; komp.release.value = re;
  nach.gain.value = 1;
  // Begrenzer nur im kräftigen Modus, das alte Spiel geht wie vorher direkt hinaus
  grenze.threshold.value = -1.5; grenze.knee.value = 0; grenze.ratio.value = 20; grenze.attack.value = 0.001; grenze.release.value = 0.12;
  nach.disconnect(); nach.connect(stark ? grenze : ende);
  ende.gain.value = stark ? GRENZE_AUSGLEICH : 1;
  if (hallG) hallG.gain.value = stark ? 0.14 : 0;
  if (gebaut) gebaut.gain.value = stark ? GEBAUT_G : 1;
}
// Musikboxen (Bluetooth, USB) schlafen bei völliger Stille ein und verschlucken danach den Anfang der nächsten Töne;
// auch der Browser legt einen stillen Ausgang schlafen. Ein unhörbar leises Rauschen (etwa −85 dB) hält beide wach.
let wach = null;
function wachHalten() {
  if (!ac || wach || ac.state !== 'running') return;
  try { wach = ac.createBufferSource(); wach.buffer = rauschen; wach.loop = true; const g = ac.createGain(); g.gain.value = 0.00006; wach.connect(g).connect(ac.destination); wach.start(); } catch { wach = null; }
}
function entsperren() {
  const a = aufbauen();
  if (a && a.state !== 'running' && a.state !== 'closed') a.resume().then(wachHalten).catch(() => {});
  else wachHalten();
}
addEventListener('pointerdown', entsperren, { capture: true, passive: true });
// iPhone: das Aufsetzen des Fingers zählt dort nicht als Erlaubnis, erst Loslassen und Klick (auch nach Anruf oder App-Wechsel)
for (const typ of ['touchend', 'click', 'keydown']) addEventListener(typ, entsperren, { capture: true, passive: true });
// Zurück ins Fenster (Alt+Tab, Tab-Wechsel): sofort wieder an, nicht erst beim nächsten Klick
const zurueck = () => { if (ac && document.visibilityState === 'visible') entsperren(); };
// Ton wartet noch auf die erste Berührung (Safari lässt den Controller dafür nicht gelten)
export const klangGesperrt = () => an && laut > 0.001 && !!navigator.userActivation && !navigator.userActivation.hasBeenActive;
addEventListener('focus', zurueck);
document.addEventListener('visibilitychange', zurueck);

// stark: kräftige Kette (ton_einstellung.js schaltet sie immer ein)
export function klangEinstellen({ toene = true, lautstaerke = 0.5, stark: s = false } = {}) {
  an = toene !== false; laut = Number(lautstaerke); if (!Number.isFinite(laut)) laut = 0.5;
  if (s !== stark) { stark = !!s; kette(); }
  if (haupt) haupt.gain.setTargetAtTime(an ? pegel() : 0, ac.currentTime, 0.02);
}
// Nur spielen, wenn der Ton wirklich zu hören ist (sonst stauen sich Töne und kommen später alle auf einmal)
function bereit() {
  if (!an || laut <= 0.001 || !ac || ac.state !== 'running') return null;
  return ac;
}
const zuf = (a, b) => a + Math.random() * (b - a);
// Ausgang für gebaute Töne und spätere Ton-Dateien: gleicher Regler, Aus-Schalter und Begrenzer wie die Synth-Töne
export function ausgang() {
  const a = aufbauen(); if (!a) return null;
  return { ac: a, haupt, gebaut, hoerbar: !!bereit() };
}

// Eingang für die Musik (musik.js): am Effekt-Regler vorbei, aber vor dem gemeinsamen Schutz-Begrenzer
export function musikEingang() { const a = aufbauen(); return a ? { ac: a, ziel: nach } : null; }
