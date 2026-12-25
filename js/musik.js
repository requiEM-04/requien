// Musik (v0.10), vollständig selbst erzeugt: ein 16-taktiges Nachtstück in d-Moll (108 Schläge je Minute), das mitspielt.
// Lagen: warme Fläche, ferner Chor mit fester Melodie, Bass, gezupfte Achtel und Sechzehntel, weiche Trommeln, hohe Streicher.
// Je schneller man unterwegs ist, desto mehr Lagen kommen dazu, immer am Taktanfang. Stehen, Menü und Laden: nur Fläche und Chor.
// In der Pause klingt es wie durch eine Tür. Eigener Schieber (ton_einstellung.js), unabhängig von den Effekt-Tönen.
import { musikEingang } from './klang.js?v=r0.2';

const BPM = 108, S16 = 60 / BPM / 4, TAKT = S16 * 16;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
// Klänge je Takt: [Bass, vier Töne der Fläche], enge Wege von Klang zu Klang
const K = { dm9: [38, 53, 57, 60, 64], b9: [34, 53, 57, 60, 62], f9: [41, 52, 55, 57, 60], c69: [36, 52, 55, 57, 62], gm9: [43, 53, 57, 58, 62], df: [41, 53, 57, 62, 64], b7: [34, 53, 57, 58, 62], c: [36, 52, 55, 60, 62], am7: [33, 52, 55, 57, 60], a4: [33, 52, 55, 57, 62] };
const FORM = ['dm9', 'dm9', 'b9', 'b9', 'f9', 'f9', 'c69', 'c69', 'gm9', 'gm9', 'df', 'df', 'b7', 'c', 'am7', 'a4'].map(k => K[k]);
// Melodie: je Takt [Sechzehntel, Ton]
const MELODIE = [
  [[0, 74], [4, 77], [6, 81]], [[2, 79], [6, 76]], [[0, 77], [4, 74], [6, 72]], [[8, 69], [12, 72]],
  [[0, 72], [4, 76], [6, 81]], [[2, 79], [8, 77], [12, 76]], [[0, 76], [6, 74]], [[4, 67], [8, 69], [12, 74]],
  [[0, 82], [4, 81], [6, 79]], [[2, 74], [8, 77]], [[0, 81], [4, 79], [6, 77]], [[2, 76], [8, 74]],
  [[0, 77], [4, 74], [6, 77], [12, 81]], [[0, 79], [6, 76], [12, 79]], [[0, 81], [8, 76]], [[0, 74], [8, 76]],
];
const ZUPF = [1, 3, 2, 4, 3, 2, 4, 1, 2, 4, 3, 1, 4, 2, 3, 2];

// Das Stück: rechnet Takt für Takt Klänge in einen AudioContext (auch in einen, der nur in eine Datei rechnet)
export class Stueck {
  constructor(ac, ziel) {
    this.ac = ac; const G = (v, z) => { const g = ac.createGain(); g.gain.value = v; g.connect(z); return g; };
    this.tuer = ac.createBiquadFilter(); this.tuer.type = 'lowpass'; this.tuer.frequency.value = 18000; this.tuer.Q.value = 0.3; this.tuer.connect(ziel);
    this.aus = G(1, this.tuer);
    // Raum: langer dunkler Nachhall, dazu Echo im punktierten Achtel (links, rechts)
    const n = Math.floor(ac.sampleRate * 3.4), ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let tief = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate, a = 0.45 + 0.5 * Math.min(1, t / 1.6); tief += (Math.random() * 2 - 1 - tief) * (1 - a); d[i] = tief * Math.exp(-t / 0.85) * Math.min(1, t / 0.02); } }
    const hall = ac.createConvolver(); hall.buffer = ir; hall.connect(G(0.85, this.aus)); this.hall = G(1, hall);
    const li = ac.createDelay(2), re = ac.createDelay(2); li.delayTime.value = S16 * 3; re.delayTime.value = S16 * 3; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; const zurueck = G(0.42, f);
    const pan = v => { const p = ac.createStereoPanner(); p.pan.value = v; p.connect(this.aus); return p; };
    this.echo = G(1, li); f.connect(li); li.connect(re); re.connect(zurueck); const el = G(0.5, pan(-0.6)), er = G(0.42, pan(0.6)); li.connect(el); re.connect(er); li.connect(G(0.25, this.hall));
    this.pump = G(1, this.aus);     // Fläche und Zupfen weichen dem Schlag kurz aus
    const r = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = r.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.rausch = r;
  }
  huelle(t, an, halten, ab, v, ziel) { const g = this.ac.createGain(), p = g.gain; p.value = 0; p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(v, t + an); p.setValueAtTime(v, t + an + halten); p.setTargetAtTime(0.0001, t + an + halten, ab / 4); g.connect(ziel); return g; }
  osz(art, f, t, bis, ziel, verstimmt = 0) { const o = this.ac.createOscillator(); o.type = art; o.frequency.value = f; o.detune.value = verstimmt; o.connect(ziel); o.start(t); o.stop(bis); return o; }

  flaeche(t, k, dauer, i) {
    const ac = this.ac, f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.6;
    const oben = 780 + 1500 * i; f.frequency.setValueAtTime(oben * 0.6, t); f.frequency.linearRampToValueAtTime(oben, t + dauer * 0.5); f.frequency.linearRampToValueAtTime(oben * 0.65, t + dauer);
    const g = this.huelle(t, 1.1, dauer - 1.1, 2.4, 0.046, this.pump); f.connect(g); const h = ac.createGain(); h.gain.value = 0.55; g.connect(h); h.connect(this.hall);
    k.slice(1).forEach((m, j) => { const p = ac.createStereoPanner(); p.pan.value = [-0.5, 0.25, -0.2, 0.55][j]; p.connect(f); for (const v of [-7, 6]) this.osz('sawtooth', hz(m), t, t + dauer + 2.6, p, v + j); });
    const s = this.huelle(t, 0.8, dauer - 0.8, 1.6, 0.034, this.aus); this.osz('sine', hz(k[0] < 36 ? k[0] + 12 : k[0]), t, t + dauer + 2, s);
  }
  // Stimme: ferner Chor auf „u“, zwei leicht verstimmte Sänger, weicher Einsatz, eine Oktave tiefer als notiert
  stimme(t, m, v) {
    const f = hz(m - 12), p = this.ac.createStereoPanner(); p.pan.value = ((m * 7) % 9 - 4) / 9; p.connect(this.aus); for (const [z, a] of [[this.hall, 0.9], [this.echo, 0.2]]) { const g = this.ac.createGain(); g.gain.value = a; p.connect(g); g.connect(z); }
    for (const [mitte, q, a] of [[330, 3.5, 1], [780, 6, 0.5]]) { const k = this.ac.createBiquadFilter(); k.type = 'bandpass'; k.frequency.value = mitte; k.Q.value = q; const g = this.huelle(t, 0.16, 0.3, 1.5, v * 2.2 * a, p); k.connect(g); for (const c of [-8, 7]) this.osz('sawtooth', f, t, t + 2.9, k, c); }
  }
  zupfen(t, m, v, i) {
    const ac = this.ac, f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 3.2; const oben = 900 + 3600 * i; f.frequency.setValueAtTime(oben, t); f.frequency.exponentialRampToValueAtTime(260, t + 0.2);
    const g = this.huelle(t, 0.004, 0.02, 0.3, v, this.pump); f.connect(g); const e = ac.createGain(); e.gain.value = 0.3; g.connect(e); e.connect(this.echo); this.osz('sawtooth', hz(m), t, t + 0.6, f, -5); this.osz('square', hz(m), t, t + 0.6, f, 6);
  }
  bass(t, m, dauer, v, i) { const f = this.ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(260 + 700 * i, t); f.frequency.setTargetAtTime(190 + 160 * i, t, 0.12); const g = this.huelle(t, 0.01, dauer, 0.16, v, this.aus); f.connect(g); this.osz('triangle', hz(m), t, t + dauer + 0.3, f); this.osz('sawtooth', hz(m), t, t + dauer + 0.3, f, 4); const s = this.ac.createGain(); s.gain.value = 0.55; s.connect(g); this.osz('sine', hz(m), t, t + dauer + 0.3, s); }
  schlag(t, v) { const g = this.huelle(t, 0.002, 0.03, 0.34, v, this.aus), o = this.osz('sine', 118, t, t + 0.5, g); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.09); }
  zisch(t, art, f0, q, dauer, v, pan = 0, hall = 0) { const ac = this.ac, s = ac.createBufferSource(); s.buffer = this.rausch; const f = ac.createBiquadFilter(); f.type = art; f.frequency.value = f0; f.Q.value = q; const p = ac.createStereoPanner(); p.pan.value = pan; p.connect(this.aus); if (hall) { const h = ac.createGain(); h.gain.value = hall; p.connect(h); h.connect(this.hall); } const g = this.huelle(t, 0.002, 0, dauer, v, p); s.connect(f); f.connect(g); s.start(t, Math.random() * 0.7); s.stop(t + dauer * 1.5); }

  // ein Takt ab Zeit t; nr läuft durch, i = Schwung 0 … 1. In Häppchen (yield): ein voller Takt legt über 200 Klangbausteine an, auf
  // einmal wäre das alle gut zwei Sekunden ein kleiner Haker im Bild
  *takt(t, nr, i) {
    const b = nr % 16, runde = Math.floor(nr / 16), k = FORM[b], zufall = () => Math.random();
    // Fläche: ein Klang über zwei Takte, wenn er gleich bleibt
    const lang = FORM[(b + 1) % 16] === k; if (b === 0 || FORM[b - 1] !== k || nr === this.erster) this.flaeche(t, k, TAKT * (lang && (b === 0 || FORM[b - 1] !== k) ? 2 : 1) + 0.15, i);
    // Chor: jede zweite Runde nur angedeutet, dann bleibt Luft
    const licht = runde % 2 === 1; MELODIE[b].forEach(([s, m], j) => { if (licht && (j > 0 || b % 2)) return; this.stimme(t + s * S16, licht ? m + 12 : m, (licht ? 0.036 : 0.058) * (0.85 + 0.3 * zufall())); });
    yield;
    if (i > 0.16) {
      const laut = 0.030 + 0.026 * i; if (i < 0.42) this.bass(t, k[0], TAKT * 0.86, laut, i); else for (const [s, d, o] of [[0, 4.6, 0], [6, 2.6, 0], [10, 3, b % 2 ? 7 : 0], [14, 1.4, 12]]) this.bass(t + s * S16, k[0] + (o === 7 && (k[0] + 7) % 12 === 4 ? 12 : o), d * S16, laut * (s ? 0.8 : 1), i);
    }
    yield;
    if (i > 0.26) for (let s = 0; s < 16; s += i > 0.6 ? 1 : 2) { if (s && s % 4 === 0) yield; this.zupfen(t + s * S16, k[ZUPF[(s + b * 3) % 16]] + (s % 8 === 6 ? 24 : 12), (s % 4 === 0 ? 0.052 : 0.036) * (0.6 + 0.5 * i) * (0.85 + 0.3 * zufall()), i); }
    yield;
    if (i > 0.36) {
      for (const s of i > 0.62 ? [0, 4, 8, 12] : [0, 10]) { this.schlag(t + s * S16, 0.12 + 0.07 * i); const g = this.pump.gain, x = t + s * S16; g.setValueAtTime(1, x); g.linearRampToValueAtTime(1 - 0.38 * i, x + 0.03); g.linearRampToValueAtTime(1, x + 0.24); }
      for (let s = 2; s < 16; s += 4) this.zisch(t + s * S16, 'highpass', 7600, 0.7, 0.07, 0.034 + 0.03 * i, 0.25);
      yield;
      if (i > 0.5) for (const s of [4, 12]) { this.zisch(t + s * S16, 'bandpass', 1750, 0.8, 0.2, 0.12 * i, -0.08, 0.35); this.zisch(t + s * S16, 'highpass', 4200, 0.6, 0.12, 0.04 * i, 0.1, 0.2); }
      yield;
      if (i > 0.62) for (let s = 0; s < 16; s++) if (s % 4) this.zisch(t + s * S16, 'highpass', 9000, 0.7, 0.035, 0.024 * (s % 2 ? 0.7 : 1.1), s % 2 ? -0.35 : 0.35);
    }
    yield;
    // Streicher: nur bei vollem Schwung, oberster Ton der Fläche zwei Lagen höher
    if (i > 0.78) for (const [m, pan] of [[k[4] + 12, -0.35], [k[3] + 12, 0.35]]) { const f = this.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2700; const p = this.ac.createStereoPanner(); p.pan.value = pan; p.connect(this.aus); const h = this.ac.createGain(); h.gain.value = 0.6; p.connect(h); h.connect(this.hall); const g = this.huelle(t, 0.35, TAKT - 0.35, 0.7, 0.024, p); f.connect(g); for (const v of [-9, 0, 9]) this.osz('sawtooth', hz(m), t, t + TAKT + 0.8, f, v); }
  }
}

// ---------- Ablauf im Spiel ----------
let wahl = { an: true, laut: 0.6 }, S = null, tor = null, uhr = 0, naechster = 0, nr = 0, soll = 0, ist = 0, laufend = false, voraus = 9, zu = false;
const pegel = () => wahl.an && laufend && document.visibilityState !== 'hidden' ? Math.pow(wahl.laut, 1.5) * 1.9 : 0;
function nachregeln(tau = 0.25) { if (tor) tor.gain.setTargetAtTime(pegel() * (zu ? 0.6 : 1), S.ac.currentTime, tau); if (S) S.tuer.frequency.setTargetAtTime(zu ? 520 : 18000, S.ac.currentTime, 0.15); }
// geplante Takte Häppchen für Häppchen abarbeiten, eins alle 16 ms (ein Takt braucht so höchstens 0,2 s, geplant wird 0,6 s voraus)
const offen = []; let laeuft = false;
function haeppchen() { if (!offen.length) { laeuft = false; return; } if (offen[0].next().done) offen.shift(); setTimeout(haeppchen, 16); }
function ticken() {
  if (!laufend || !wahl.an || document.visibilityState === 'hidden') return;
  const e = musikEingang(); if (!e || e.ac.state !== 'running') return;
  if (!S) { tor = e.ac.createGain(); tor.gain.value = 0; tor.connect(e.ziel); S = new Stueck(e.ac, tor); naechster = 0; nachregeln(0.8); }
  const jetzt = e.ac.currentTime;
  if (naechster < jetzt + 0.02) { naechster = jetzt + 0.12; S.erster = nr; }   // Anfang oder nach einer Lücke
  while (naechster < jetzt + voraus) {
    ist += Math.max(-0.22, Math.min(0.34, soll - ist)); offen.push(S.takt(naechster, nr, Math.max(0, Math.min(1, ist)))); nr++; naechster += TAKT;
  }
  if (offen.length && !laeuft) { laeuft = true; haeppchen(); }
}
export function musikEinstellen(w) { wahl = w; nachregeln(0.08); if (w.an) ticken(); }
// los (nach dem ersten Klick hörbar); imSpiel: kurz vorausplanen, damit der Schwung schnell ankommt. Vorher weit voraus, damit
// das Laden keine Lücken reißt
export function musikStart(imSpiel = false) { voraus = imSpiel ? 0.6 : 9; if (!laufend) { laufend = true; uhr = setInterval(ticken, 120); document.addEventListener('visibilitychange', () => { nachregeln(0.1); ticken(); }); } nachregeln(); }
// Schwung 0 … 1 (start.js, je Bild) und Pause (gedämpft)
export function musikSchwung(x, gedaempft) { soll = x; if (gedaempft !== zu) { zu = gedaempft; nachregeln(); } }
