// Bewegungs-Töne (v0.10 neu abgestimmt), alles selbst erzeugt, keine Dateien:
// - Fahrtwind in zwei Lagen (tiefes Rauschen und feiner Zug), schwillt mit dem Tempo an und flattert leicht
// - Schritte auf Stein im Takt der Füße, Absprung, Doppelsprung, Wandtritt, Landung mit Gewicht nach Fallhöhe, Hochziehen
// - Slide (Stein) und Gleiten (Schiene singt mit dem Tempo), Luft-Dash
// - Wurfhaken: Seil zischt hinaus, Metall greift, Seil knarzt unter Last, Loslassen; im guten Moment klingt ein heller Dreiklang
// - Gold: Töne aus der Tonart der Musik (d-Moll), jeder weitere Splitter in kurzer Folge klingt höher
// - Eintauchen ins Wolkenmeer, ferne Turmglocke
// Gleicher Ausgang wie alle Effekt-Töne (klang.js: Regler, Aus-Schalter, Begrenzer, Raumhall).
import { ausgang } from './klang.js?v=v0.16';

let RAUSCH = null;
const rauschen = ac => {
  if (RAUSCH && RAUSCH.sampleRate === ac.sampleRate) return RAUSCH;
  const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return (RAUSCH = b);
};
const LAUT = 0.6;        // gemeinsamer Pegel der Einzeltöne, gemessen gegen Musik und Fahrtwind (Spitzen um −6 dB)
const zuf = (a, b) => a + Math.random() * (b - a);
// Lautstärke steht vor dem Anfang auf 0: sonst klickt das erste Abtastwertchen mit voller Lautstärke
const huelle = (ac, t, att, rel, gain) => { const g = ac.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain * LAUT, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + att + rel); return g; };
const seite = (a, pan) => { if (!pan) return a.gebaut; const p = a.ac.createStereoPanner(); p.pan.value = pan; p.connect(a.gebaut); return p; };
// ein Rausch-Stoß: typ/f0→f1 (Filter), att/rel (s), gain, pan
export function stoss(a, t, { typ = 'bandpass', q = 1, f0, f1 = f0, att = 0.005, rel = 0.1, gain = 0.1, pan = 0 }) {
  const ac = a.ac, s = ac.createBufferSource(); s.buffer = rauschen(ac); s.loop = true;
  const f = ac.createBiquadFilter(); f.type = typ; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + att + rel);
  s.connect(f).connect(huelle(ac, t, att, rel, gain)).connect(seite(a, pan)); s.start(t, Math.random() * 1.5); s.stop(t + att + rel + 0.05);
}
// ein Ton: Grundton f0→f1, Teiltöne [[Vielfaches, Anteil, Ausklang-Faktor]]
export function ton(a, t, { f0, f1 = f0, zug = 0.08, att = 0.003, rel = 0.2, gain = 0.1, art = 'sine', teile = [[1, 1, 1]], pan = 0 }) {
  const ac = a.ac, ziel = seite(a, pan);
  for (const [x, v, d] of teile) {
    const o = ac.createOscillator(); o.type = art; o.frequency.setValueAtTime(f0 * x, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1 * x, t + zug);
    o.connect(huelle(ac, t, att, rel * d, gain * v)).connect(ziel); o.start(t); o.stop(t + att + rel * d + 0.05);
  }
}
const GOLD = [74, 77, 79, 81, 84, 86, 89, 91, 93, 96];   // d-Moll-Fünfton-Reihe, wie die Musik
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export class Bewegungston {
  constructor() { this.wind = null; this.schleif = null; this.glockeT = 25; }
  // beim Tippen auf „Weiter“: das Rauschen jetzt rechnen, nicht erst beim ersten Schritt
  vorbereiten() { const a = ausgang(); if (a) rauschen(a.ac); }

  // je Schritt: tempo m/s waagrecht, vy m/s senkrecht, luft = nicht am Boden, slide / schiene laufen, seil = hängt am Haken
  bild(dt, { tempo = 0, vy = 0, luft = false, slide = false, schiene = false, seil = false, laufen = 7, rennen = 11, an = true, glocke = false } = {}) {
    const a = ausgang(); if (!a || !a.hoerbar) { this.stumm(); return; }
    const ac = a.ac, t = ac.currentTime, v = Math.hypot(tempo, luft || schiene ? vy : 0);
    const st = an ? Math.max(0, Math.min(1, (v - laufen * 0.85) / Math.max(1, rennen * 1.9 - laufen * 0.85))) : 0;
    if (st > 0.01 && !this.wind) {
      const s = ac.createBufferSource(); s.buffer = rauschen(ac); s.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.55; f.frequency.value = 320; const g = ac.createGain(); g.gain.value = 0;
      const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 1.8; f2.frequency.value = 1500; const g2 = ac.createGain(); g2.gain.value = 0;
      s.connect(f).connect(g).connect(a.gebaut); s.connect(f2).connect(g2).connect(a.gebaut); s.start(); this.wind = { s, f, g, f2, g2, w: 0 };
    }
    if (this.wind) {
      const W = this.wind; W.w += dt; const boe = 1 + 0.22 * Math.sin(W.w * 5.1) * Math.sin(W.w * 1.9 + 1);   // Flattern
      W.g.gain.setTargetAtTime(0.075 * st * st * boe, t, 0.1); W.f.frequency.setTargetAtTime(260 + 520 * st, t, 0.2);
      W.g2.gain.setTargetAtTime(0.030 * st * st * st * (luft ? 1.5 : 1), t, 0.12); W.f2.frequency.setTargetAtTime(1100 + 1700 * st * boe, t, 0.18);
      if (st <= 0.01 && W.g.gain.value < 0.0008) { W.s.stop(); this.wind = null; }
    }
    // Slide auf Stein oder Gleiten auf Metall, solange es läuft
    const art = schiene ? 'schiene' : slide ? 'slide' : null;
    if (this.schleif && this.schleif.art !== art) { const S = this.schleif; S.g.gain.setTargetAtTime(0.0001, t, 0.05); S.s.stop(t + 0.35); S.o?.forEach(o => o.stop(t + 0.35)); this.schleif = null; }
    if (art && !this.schleif) {
      const s = ac.createBufferSource(); s.buffer = rauschen(ac); s.loop = true; const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = art === 'slide' ? 0.9 : 7; const f2 = ac.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = art === 'slide' ? 1.2 : 11; const m = ac.createGain(); m.gain.value = art === 'slide' ? 0.5 : 1.1;
      s.connect(f).connect(g); s.connect(f2).connect(m).connect(g); g.connect(a.gebaut); s.start(); const S = this.schleif = { art, s, f, f2, g, krumen: 0, o: null };
      if (art === 'schiene') { const og = ac.createGain(); og.gain.value = 0.1; og.connect(g); S.o = [1, 2.76].map((x, i) => { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = 300 * x; const q = ac.createGain(); q.gain.value = i ? 0.35 : 1; o.connect(q).connect(og); o.start(); o.x = x; return o; }); }
      g.gain.linearRampToValueAtTime(art === 'slide' ? 0.07 : 0.10, t + 0.05);
    }
    if (this.schleif) {
      const S = this.schleif, k = Math.min(1, v / 30);
      if (S.art === 'slide') { S.f.frequency.setTargetAtTime(420 + 700 * k, t, 0.1); S.f2.frequency.setTargetAtTime(1500 + 1500 * k, t, 0.1); }
      else { S.f.frequency.setTargetAtTime(900 + 900 * k, t, 0.1); S.f2.frequency.setTargetAtTime(2300 + 2300 * k, t, 0.1); for (const o of S.o) o.frequency.setTargetAtTime((210 + 330 * k) * o.x, t, 0.08); }
      if ((S.krumen -= dt) <= 0) { S.krumen = zuf(0.03, 0.08); stoss(a, t, { q: 4, f0: S.art === 'slide' ? zuf(1800, 4200) : zuf(3500, 7000), att: 0.001, rel: 0.02, gain: zuf(0.015, 0.035), pan: zuf(-0.4, 0.4) }); }
    }
    // Seil knarzt unter Last, je schneller der Schwung, desto dichter
    if (seil) { this.knarz = (this.knarz ?? 0.2) - dt; if (this.knarz <= 0) { this.knarz = zuf(0.10, 0.34) * (1.4 - Math.min(0.9, v / 28)); stoss(a, t, { q: 9, f0: zuf(420, 820), f1: zuf(380, 700), att: 0.004, rel: zuf(0.03, 0.07), gain: 0.03 + 0.03 * Math.min(1, v / 25), pan: zuf(-0.2, 0.2) }); } } else this.knarz = 0.15;
    // ferne Turmglocke, etwa alle anderthalb Minuten zwei Schläge
    if (glocke && an && (this.glockeT -= dt) <= 0) { this.glockeT = zuf(80, 120); for (const d of [0, 2.6]) ton(a, t + d, { f0: 146.8, att: 0.006, rel: 5.5, gain: 0.016, teile: [[0.5, 0.7, 1.3], [1, 1, 1], [1.19, 0.6, 0.8], [1.5, 0.35, 0.6], [2, 0.5, 0.55], [2.74, 0.2, 0.3], [4.1, 0.1, 0.16]], pan: -0.25 }); }
  }
  los(f) { const a = ausgang(); if (a && a.hoerbar) f(a, a.ac.currentTime); }

  // Fuß setzt auf: Absatz (dumpf), Sohle (Klick) und Schleifen; links und rechts etwas verschieden
  schritt(rechts, tempo) { this.los((a, t) => {
    const k = Math.min(1, tempo / 14), pan = rechts ? 0.14 : -0.14, h = rechts ? 1 : 1.07;
    ton(a, t, { f0: zuf(128, 150) * h, f1: 62, zug: 0.04, att: 0.002, rel: 0.055, gain: 0.04 + 0.05 * k, pan });
    stoss(a, t, { q: 1.6, f0: zuf(1500, 2100) * h, f1: 900, att: 0.001, rel: 0.035, gain: 0.03 + 0.045 * k, pan });
    stoss(a, t + 0.012, { typ: 'highpass', q: 0.7, f0: 3200, f1: 2600, att: 0.006, rel: 0.05, gain: 0.008 + 0.012 * k, pan });
  }); }
  absprung(doppel = false) { this.los((a, t) => {
    if (!doppel) { ton(a, t, { f0: 150, f1: 70, zug: 0.05, rel: 0.08, gain: 0.08 }); stoss(a, t, { q: 1.4, f0: 1500, f1: 800, att: 0.001, rel: 0.05, gain: 0.05 }); }
    stoss(a, t, { q: 0.8, f0: doppel ? 800 : 450, f1: doppel ? 2900 : 1500, att: 0.025, rel: doppel ? 0.2 : 0.22, gain: doppel ? 0.14 : 0.07 });
    if (doppel) stoss(a, t, { typ: 'lowpass', q: 0.7, f0: 420, f1: 140, att: 0.008, rel: 0.14, gain: 0.06 });
  }); }
  wandtritt() { this.los((a, t) => {
    ton(a, t, { f0: 175, f1: 72, zug: 0.05, rel: 0.1, gain: 0.13 }); stoss(a, t, { q: 1.5, f0: 1900, f1: 900, att: 0.001, rel: 0.06, gain: 0.09 });
    stoss(a, t + 0.02, { q: 0.8, f0: 600, f1: 2400, att: 0.03, rel: 0.24, gain: 0.07 });
  }); }
  hochziehen() { this.los((a, t) => { stoss(a, t, { q: 1.6, f0: 1300, f1: 700, att: 0.002, rel: 0.06, gain: 0.07 }); ton(a, t, { f0: 130, f1: 80, rel: 0.07, gain: 0.06 }); stoss(a, t + 0.05, { q: 0.8, f0: 500, f1: 1100, att: 0.06, rel: 0.16, gain: 0.035 }); }); }
  // Luft-Dash: scharfer Luftzug nach oben, darunter ein dumpfer Windstoß
  dash() { this.los((a, t) => {
    ton(a, t, { f0: 110, f1: 46, zug: 0.12, att: 0.004, rel: 0.2, gain: 0.13 });
    stoss(a, t, { q: 0.9, f0: 420, f1: 3600, att: 0.02, rel: 0.3, gain: 0.12 }); stoss(a, t + 0.004, { typ: 'lowpass', q: 0.8, f0: 380, f1: 90, att: 0.01, rel: 0.24, gain: 0.09 });
    stoss(a, t + 0.05, { typ: 'highpass', q: 0.7, f0: 2600, f1: 6200, att: 0.04, rel: 0.28, gain: 0.03 });
  }); }
  // Einhaken: das Seil zischt hinaus, nach flug Sekunden greift das Metall, das Seil strafft sich
  einhaken(flug = 0.08) { this.los((a, t) => {
    stoss(a, t, { q: 1.4, f0: 600, f1: 3800, att: 0.008, rel: flug + 0.05, gain: 0.08 });
    const g = t + flug; ton(a, g, { f0: 1180, att: 0.001, rel: 0.3, gain: 0.030, teile: [[1, 1, 0.8], [1.51, 0.7, 1], [2.37, 0.5, 0.6], [3.62, 0.3, 0.35]] });
    stoss(a, g, { q: 2.5, f0: 2400, f1: 1300, att: 0.001, rel: 0.05, gain: 0.09 }); ton(a, g, { f0: 190, f1: 85, zug: 0.06, rel: 0.13, gain: 0.12 });
    stoss(a, g + 0.05, { q: 7, f0: 520, f1: 900, att: 0.02, rel: 0.12, gain: 0.05 });
  }); }
  // Loslassen: Luftzug nach Schwung; im guten Moment dazu ein heller Dreiklang
  loslassen(tempo = 0, perfekt = false) { this.los((a, t) => {
    const st = Math.min(1, tempo / 22); stoss(a, t, { q: 0.8, f0: 500, f1: 1800 + 1800 * st, att: 0.02, rel: 0.26, gain: 0.10 + 0.09 * st }); stoss(a, t, { q: 3, f0: 1500, f1: 700, att: 0.001, rel: 0.04, gain: 0.05 });
    if (perfekt) { [74, 81, 88].forEach((m, i) => ton(a, t + i * 0.045, { f0: hz(m), att: 0.004, rel: 0.7, gain: 0.028, teile: [[1, 1, 1], [2, 0.3, 0.6], [3.01, 0.12, 0.35]], pan: (i - 1) * 0.3 })); ton(a, t, { f0: 98, f1: 52, zug: 0.12, rel: 0.24, gain: 0.12 }); }
  }); }
  // Gold: Glöckchen aus der Tonart der Musik, steigt mit der Folge; beim letzten Splitter ein ganzer Lauf
  sammeln(kette = 0, alle = false) { this.los((a, t) => {
    const i = Math.min(kette, GOLD.length - 2), toene = alle ? [74, 77, 81, 84, 86, 89, 93, 98] : [GOLD[i], GOLD[i + 1]];
    toene.forEach((m, j) => ton(a, t + j * (alle ? 0.09 : 0.065), { f0: hz(m), att: 0.002, rel: alle ? 1.1 : 0.55, gain: 0.030, teile: [[1, 1, 1], [2.01, 0.4, 0.6], [3.98, 0.16, 0.3]], pan: (j % 2 ? 0.2 : -0.2) }));
    stoss(a, t, { typ: 'highpass', q: 0.7, f0: 6500, f1: 9000, att: 0.01, rel: 0.22, gain: 0.014 });
  }); }
  // Sprungtuch: gespanntes Segel schlägt, dann federt es hell nach oben
  tuch() { this.los((a, t) => { ton(a, t, { f0: 92, f1: 210, zug: 0.16, att: 0.003, rel: 0.26, gain: 0.15 }); stoss(a, t, { typ: 'lowpass', q: 0.9, f0: 1300, f1: 260, att: 0.002, rel: 0.12, gain: 0.13 }); stoss(a, t + 0.03, { q: 0.8, f0: 500, f1: 2600, att: 0.05, rel: 0.34, gain: 0.09 }); }); }
  // Aufwind: ein langer Zug nach oben
  aufwind() { this.los((a, t) => { stoss(a, t, { q: 0.9, f0: 260, f1: 1500, att: 0.18, rel: 0.75, gain: 0.13 }); stoss(a, t + 0.1, { q: 3, f0: 900, f1: 2300, att: 0.2, rel: 0.6, gain: 0.03 }); }); }
  // Sternlicht: offener Akkord, der in die Höhe steigt
  stern(alle = false) { this.los((a, t) => { const m = alle ? [62, 69, 74, 77, 81, 86, 89, 93, 98] : [69, 74, 81, 86, 93]; m.forEach((n, i) => ton(a, t + i * 0.13, { f0: hz(n), att: 0.01, rel: 1.9, gain: 0.026, teile: [[1, 1, 1], [2, 0.3, 0.7], [3.01, 0.14, 0.4]], pan: (i % 2 ? 0.3 : -0.3) })); stoss(a, t + 0.2, { typ: 'highpass', q: 0.7, f0: 4000, f1: 9000, att: 0.4, rel: 1, gain: 0.012 }); }); }
  // Große Glocke: tief und lang, von weitem leiser und dumpfer
  grosseGlocke(kraft = 1, weit = 0) { this.los((a, t) => { const n = 1 / (1 + weit / 55), g = 0.085 * kraft * (0.25 + 0.75 * n); ton(a, t, { f0: 146.8, att: 0.004, rel: 5.2, gain: g, teile: [[0.5, 0.7, 1.3], [1, 1, 1], [1.19, 0.6, 0.8], [1.5, 0.35, 0.6], [2, 0.5 * n + 0.1, 0.55], [2.74, 0.3 * n, 0.3], [4.1, 0.2 * n, 0.16]] }); stoss(a, t, { q: 2, f0: 900, f1: 500, att: 0.001, rel: 0.06, gain: 0.05 * n * kraft }); }); }
  // Taubenschwarm fliegt auf: viele kurze Flügelschläge, die sich verlieren
  fluegel(nah = 1) { this.los((a, t) => { for (let i = 0; i < 16; i++) { const d = i * 0.045 + zuf(0, 0.03); stoss(a, t + d, { q: 1.1, f0: zuf(700, 1500), f1: 420, att: 0.006, rel: 0.035, gain: 0.045 * nah * (1 - i / 19), pan: zuf(-0.6, 0.6) }); } }); }
  aufsetzen() { this.los((a, t) => { ton(a, t, { f0: 760, att: 0.001, rel: 0.26, gain: 0.035, teile: [[1, 1, 1], [2.76, 0.6, 0.6], [5.4, 0.25, 0.3]] }); stoss(a, t, { q: 3, f0: 2600, f1: 1600, att: 0.001, rel: 0.08, gain: 0.07 }); ton(a, t, { f0: 160, f1: 70, rel: 0.1, gain: 0.11 }); }); }
  // Landung: fall m/s bestimmt Gewicht, Tiefe und Nachrieseln
  landung(fall) { if (fall < 3) return; this.los((a, t) => {
    const st = Math.min(1, (fall - 3) / 19); ton(a, t, { f0: 150 - 45 * st, f1: 42, zug: 0.05 + 0.05 * st, att: 0.002, rel: 0.09 + 0.24 * st, gain: 0.10 + 0.13 * st });
    stoss(a, t, { typ: 'lowpass', q: 0.8, f0: 900 + 500 * st, f1: 160, att: 0.002, rel: 0.09 + 0.2 * st, gain: 0.08 + 0.13 * st }); stoss(a, t, { q: 1.4, f0: 1700, f1: 800, att: 0.001, rel: 0.05, gain: 0.05 + 0.05 * st });
    const n = Math.round(9 * st); for (let i = 0; i < n; i++) { const d = 0.03 + Math.pow(Math.random(), 1.6) * (0.2 + 0.35 * st); stoss(a, t + d, { q: 4, f0: zuf(2000, 5600), att: 0.001, rel: zuf(0.015, 0.035), gain: (0.018 + 0.035 * st) * (1 - d), pan: zuf(-0.5, 0.5) }); }
  }); }
  // Eintauchen ins Wolkenmeer: dumpfer, weicher Schwall, beim Auftauchen ein Zug nach oben
  eintauchen() { this.los((a, t) => { stoss(a, t, { typ: 'lowpass', q: 0.8, f0: 1500, f1: 130, att: 0.05, rel: 0.5, gain: 0.2 }); ton(a, t, { f0: 95, f1: 38, zug: 0.3, att: 0.03, rel: 0.45, gain: 0.14 }); stoss(a, t + 0.3, { q: 0.8, f0: 300, f1: 1700, att: 0.14, rel: 0.25, gain: 0.06 }); }); }
  stumm() {
    if (this.wind) { try { this.wind.s.stop(); } catch (e) { /* schon aus */ } this.wind = null; }
    if (this.schleif) { try { this.schleif.s.stop(); this.schleif.o?.forEach(o => o.stop()); } catch (e) { /* schon aus */ } this.schleif = null; }
  }
}
