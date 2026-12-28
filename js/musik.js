// Musik, vollständig selbst erzeugt, keine Dateien. Sechs Stücke in d-Moll, die mitspielen:
// wald = die Reise durch den Nimmerhain, stadt = ein langsamer Dreier wie ein Trauerzug, naht = ein Wiegenlied auf einer Spieldose, der Zähne fehlen, darunter ein Webstuhl, aeterna = Orgel und Chor sehr langsam, darin Reste von Wald und Wiegenlied, kampf = Streicher und große Trommeln,
// warten = nur ein tiefer Ton (Aufwachen, letzter Schnitt, Niederlage). Gewechselt wird immer am Taktanfang.
// Je schneller man unterwegs ist (im Kampf: je weiter der Kampf), desto mehr Lagen kommen dazu. In der Pause klingt es wie durch eine Tür.
// Eigener Schieber (ton_einstellung.js), unabhängig von den Effekt-Tönen.
import { musikEingang } from './klang.js?v=r0.7';

const hz = m => 440 * Math.pow(2, (m - 69) / 12);
// Klänge je Takt: [Bass, vier Töne der Fläche], dunkle Dreiklänge in enger Lage; es = der fremde Klang kurz vor dem Schluss
const K = { dm: [38, 50, 57, 62, 65], b: [34, 50, 58, 62, 65], gm: [43, 50, 55, 58, 62], a: [33, 49, 57, 61, 64], a4: [33, 50, 57, 62, 64], f: [41, 48, 57, 60, 65], c: [36, 52, 55, 60, 64], es: [39, 51, 55, 58, 63], d5: [38, 45, 50, 57, 62] };
const form = t => t.split(' ').map(n => K[n]);
// melodie: je Takt [Sechzehntel, Ton]; schritte = Sechzehntel je Takt
const STUECKE = {
  wald: { bpm: 84, schritte: 16, form: form('dm dm b b gm gm a4 a dm dm f c gm es a4 a'), melodie: [
    [[0, 74]], [[8, 77], [12, 76]], [[0, 77]], [[8, 74], [12, 72]], [[0, 70]], [[8, 69], [12, 70]], [[0, 74]], [[0, 73]],
    [[0, 74], [8, 81]], [[8, 79], [12, 77]], [[0, 81]], [[0, 79], [12, 76]], [[0, 74], [8, 77]], [[0, 75], [8, 79]], [[0, 74]], [[0, 73]]] },
  stadt: { bpm: 69, schritte: 12, orgel: true, form: form('dm dm gm dm b f es a dm c b f gm dm a4 a'), melodie: [
    [[0, 81]], [[0, 79], [8, 77]], [[0, 79]], [[0, 77], [8, 76]], [[0, 74]], [[0, 77]], [[0, 79], [8, 75]], [[0, 76]],
    [[0, 77]], [[0, 76], [8, 79]], [[0, 77]], [[0, 81]], [[0, 82], [8, 79]], [[0, 81]], [[0, 76]], [[0, 73]]] },
  naht: { bpm: 73, schritte: 12, orgel: true, wiege: true, form: form('dm gm dm a dm b gm a f c gm dm es gm a dm'), melodie: [
    [[0, 81], [8, 77]], [[0, 79], [8, 74]], [[0, 77], [4, 76], [8, 74]], [[0, 73]], [[0, 81], [8, 77]], [[0, 82], [8, 77]], [[0, 79], [4, 77], [8, 74]], [[0, 76]],
    [[0, 77], [8, 81]], [[0, 79], [8, 76]], [[0, 82], [4, 81], [8, 79]], [[0, 81]], [[0, 79], [8, 75]], [[0, 74], [8, 70]], [[0, 73], [4, 76], [8, 73]], [[0, 74]]] },
  aeterna: { bpm: 54, schritte: 12, orgel: true, form: form('dm dm es dm b gm es a dm c f gm b es a4 a'), melodie: [
    [[0, 74]], [], [[0, 75]], [[8, 74]], [[0, 77]], [[0, 74], [8, 70]], [[0, 79]], [[0, 73]],
    [[0, 81], [8, 77]], [[0, 79], [8, 76]], [[0, 77]], [[0, 79], [8, 74]], [[0, 82]], [[0, 79], [8, 75]], [[0, 76]], [[0, 73]]] },
  kampf: { bpm: 138, schritte: 16, kampf: true, form: form('dm dm b b gm gm es a dm dm f c gm b es a'), melodie: [
    [], [], [], [], [], [], [[0, 75]], [[0, 73]],
    [[0, 74]], [[0, 77], [8, 76]], [[0, 81]], [[0, 79]], [[0, 82]], [[0, 81], [8, 77]], [[0, 79]], [[0, 76], [8, 73]]] },
  warten: { bpm: 60, schritte: 16, form: form('d5 d5 d5 d5'), melodie: [[], [], [], []] },
};
// Streicherfigur im Kampf: 3+3+2, Ziffer = Ton des Klangs (0 = Grundton)
const FIGUR = [0, 0, 1, 0, 0, 2, 0, 1, 0, 0, 1, 0, 0, 2, 3, 2], BETONT = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0];

// Das Stück: rechnet Takt für Takt Klänge in einen AudioContext (auch in einen, der nur in eine Datei rechnet)
export class Stueck {
  constructor(ac, ziel) {
    this.ac = ac; this.stueck('wald'); const G = (v, z) => { const g = ac.createGain(); g.gain.value = v; g.connect(z); return g; };
    this.tuer = ac.createBiquadFilter(); this.tuer.type = 'lowpass'; this.tuer.frequency.value = 18000; this.tuer.Q.value = 0.3; this.tuer.connect(ziel);
    this.aus = G(1, this.tuer);
    // Raum: langer dunkler Nachhall, dazu Echo im punktierten Achtel (links, rechts)
    const n = Math.floor(ac.sampleRate * 3.4), ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let tief = 0; for (let i = 0; i < n; i++) { const t = i / ac.sampleRate, a = 0.45 + 0.5 * Math.min(1, t / 1.6); tief += (Math.random() * 2 - 1 - tief) * (1 - a); d[i] = tief * Math.exp(-t / 0.85) * Math.min(1, t / 0.02); } }
    const hall = ac.createConvolver(); hall.buffer = ir; hall.connect(G(0.85, this.aus)); this.hall = G(1, hall);
    const li = ac.createDelay(2), re = ac.createDelay(2); li.delayTime.value = 0.42; re.delayTime.value = 0.42; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; const zurueck = G(0.42, f);
    const pan = v => { const p = ac.createStereoPanner(); p.pan.value = v; p.connect(this.aus); return p; };
    this.echo = G(1, li); f.connect(li); li.connect(re); re.connect(zurueck); const el = G(0.5, pan(-0.6)), er = G(0.42, pan(0.6)); li.connect(el); re.connect(er); li.connect(G(0.25, this.hall));
    const r = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = r.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.rausch = r;
  }
  stueck(name) { this.name = name; this.s = STUECKE[name]; this.s16 = 15 / this.s.bpm; this.dauer = this.s16 * this.s.schritte; }
  huelle(t, an, halten, ab, v, ziel) { const g = this.ac.createGain(), p = g.gain; p.value = 0; p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(v, t + an); p.setValueAtTime(v, t + an + halten); p.setTargetAtTime(0.0001, t + an + halten, ab / 4); g.connect(ziel); return g; }
  osz(art, f, t, bis, ziel, verstimmt = 0) { const o = this.ac.createOscillator(); o.type = art; o.frequency.value = f; o.detune.value = verstimmt; o.connect(ziel); o.start(t); o.stop(bis); return o; }

  // Fläche: Streicher im Hintergrund, in der Stadt eine Orgel aus Sinustönen (Grundton, Oktave, Quinte darüber)
  flaeche(t, k, dauer, i, { orgel, kampf }) {
    const ac = this.ac, v = kampf ? 0.7 : 1, f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.5;
    const oben = orgel ? 1900 : 520 + 900 * i; f.frequency.setValueAtTime(oben * 0.6, t); f.frequency.linearRampToValueAtTime(oben, t + dauer * 0.5); f.frequency.linearRampToValueAtTime(oben * 0.65, t + dauer);
    const g = this.huelle(t, kampf ? 0.25 : 1.1, Math.max(0.1, dauer - 1.1), 2.2, 0.046 * v, this.aus); f.connect(g); const h = ac.createGain(); h.gain.value = 0.6; g.connect(h); h.connect(this.hall);
    k.slice(1).forEach((m, j) => { const p = ac.createStereoPanner(); p.pan.value = [-0.5, 0.25, -0.2, 0.55][j]; p.connect(f);
      if (orgel) for (const [o, a] of [[0, 0.8], [12, 0.42], [19, 0.16]]) { const q = ac.createGain(); q.gain.value = a; q.connect(p); this.osz('sine', hz(m + o), t, t + dauer + 2.4, q, j - 2); }
      else for (const w of [-7, 6]) this.osz('sawtooth', hz(m), t, t + dauer + 2.4, p, w + j); });
    const s = this.huelle(t, 0.8, Math.max(0.1, dauer - 0.8), 1.6, 0.04 * v, this.aus); this.osz('sine', hz(k[0] < 36 ? k[0] + 12 : k[0]), t, t + dauer + 2, s);
  }
  // Stimme: ferner Chor auf „u“, zwei leicht verstimmte Sänger, weicher Einsatz, eine Oktave tiefer als notiert. Fast jede zweite kippt und sackt weg (krank)
  stimme(t, m, v) {
    const f = hz(m - 12), krank = Math.random() < 0.45 ? 40 + Math.random() * 70 : 0, p = this.ac.createStereoPanner(); p.pan.value = ((m * 7) % 9 - 4) / 9; p.connect(this.aus); for (const [z, a] of [[this.hall, 0.9], [this.echo, 0.2]]) { const g = this.ac.createGain(); g.gain.value = a; p.connect(g); g.connect(z); }
    for (const [mitte, q, a] of [[330, 3.5, 1], [780, 6, 0.5]]) { const k = this.ac.createBiquadFilter(); k.type = 'bandpass'; k.frequency.value = mitte; k.Q.value = q; const g = this.huelle(t, 0.16, 0.3, 1.5, v * 2.2 * a, p); k.connect(g); for (const c of [-8, 7]) { const o = this.osz('sawtooth', f, t, t + 2.9, k, c); if (krank) o.detune.setTargetAtTime(c - krank, t + 0.35, 0.8); } }
  }
  // Spieldose: Stahlzunge mit zwei Obertönen, dazu das Klicken des Stifts. Manche Zunge ist verbogen und klingt zu tief
  dose(t, m, v) {
    const schief = m % 5 === 1 ? -34 : m % 7 === 3 ? 22 : 0, p = this.ac.createStereoPanner(); p.pan.value = ((m * 5) % 9 - 4) / 7; p.connect(this.aus); for (const [z, a] of [[this.hall, 0.7], [this.echo, 0.25]]) { const g = this.ac.createGain(); g.gain.value = a; p.connect(g); g.connect(z); }
    for (const [o, a, ab] of [[1, 1, 2.2], [3.01, 0.22, 0.9], [6.24, 0.1, 0.28]]) this.osz('sine', hz(m) * o, t, t + ab + 0.4, this.huelle(t, 0.003, 0, ab, v * a, p), schief);
    this.zisch(t, 'bandpass', 4200, 2, 0.02, v * 0.3, p.pan.value, 0.2);
  }
  // Webstuhl: Holz auf Holz, tief (die Lade schlägt an) oder hoch (das Schiffchen fliegt durch)
  holz(t, v, hoch = 0) { const g = this.huelle(t, 0.002, 0.01, hoch ? 0.1 : 0.2, v, this.aus); this.osz('sine', hoch ? 410 : 128, t, t + 0.4, g); const h = this.ac.createGain(); h.gain.value = 0.7; g.connect(h); h.connect(this.hall); this.zisch(t, 'bandpass', hoch ? 1900 : 760, 3.5, hoch ? 0.05 : 0.08, v * 1.7, hoch ? 0.4 : -0.3, 0.6); }
  // Kurz gestrichen: zwei verstimmte Saiten, der Bogen setzt hart an und lässt los
  streich(t, m, d, v, i) {
    const ac = this.ac, f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.9; const oben = 1000 + 2300 * i; f.frequency.setValueAtTime(oben * 1.6, t); f.frequency.setTargetAtTime(oben * 0.55, t + 0.02, 0.07);
    const g = this.huelle(t, 0.012, d * 0.55, 0.2, v, this.aus); f.connect(g); const h = ac.createGain(); h.gain.value = 0.45; g.connect(h); h.connect(this.hall); this.osz('sawtooth', hz(m), t, t + d + 0.3, f, -6); this.osz('sawtooth', hz(m), t, t + d + 0.3, f, 7);
  }
  // Tiefes Blech: schwillt an und wird dabei heller
  blech(t, m, d, v) {
    const ac = this.ac, f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(160, t); f.frequency.linearRampToValueAtTime(900, t + d * 0.6); f.frequency.linearRampToValueAtTime(260, t + d);
    const g = this.huelle(t, d * 0.45, d * 0.2, 0.7, v, this.aus); f.connect(g); const h = ac.createGain(); h.gain.value = 0.5; g.connect(h); h.connect(this.hall); for (const [o, c] of [[0, -5], [0, 6], [7, 0]]) this.osz('sawtooth', hz(m + o), t, t + d + 0.9, f, c);
  }
  bass(t, m, dauer, v, i) { const f = this.ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(260 + 700 * i, t); f.frequency.setTargetAtTime(190 + 160 * i, t, 0.12); const g = this.huelle(t, 0.01, dauer, 0.16, v, this.aus); f.connect(g); this.osz('triangle', hz(m), t, t + dauer + 0.3, f); this.osz('sawtooth', hz(m), t, t + dauer + 0.3, f, 4); const s = this.ac.createGain(); s.gain.value = 0.55; s.connect(g); this.osz('sine', hz(m), t, t + dauer + 0.3, s); }
  // Große Trommel: Fell (fallender Ton), Schlag (kurzes Rauschen) und viel Raum. hoch = kleinere Trommel
  trommel(t, v, hoch = 0) {
    const f0 = hoch ? 150 : 92, g = this.huelle(t, 0.002, 0.04, hoch ? 0.36 : 0.62, v, this.aus), o = this.osz('sine', f0, t, t + 0.9, g); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.52, t + 0.13);
    const h = this.ac.createGain(); h.gain.value = 0.55; g.connect(h); h.connect(this.hall); this.zisch(t, 'lowpass', hoch ? 900 : 520, 0.6, 0.09, v * 0.9, hoch ? 0.3 : -0.1, 0.5); this.zisch(t, 'bandpass', hoch ? 1700 : 1150, 0.8, 0.05, v * 1.1, hoch ? 0.3 : -0.1, 0.3);   // der Anschlag trägt auch über kleine Lautsprecher
  }
  zisch(t, art, f0, q, dauer, v, pan = 0, hall = 0) { const ac = this.ac, s = ac.createBufferSource(); s.buffer = this.rausch; const f = ac.createBiquadFilter(); f.type = art; f.frequency.value = f0; f.Q.value = q; const p = ac.createStereoPanner(); p.pan.value = pan; p.connect(this.aus); if (hall) { const h = ac.createGain(); h.gain.value = hall; p.connect(h); h.connect(this.hall); } const g = this.huelle(t, 0.002, 0, dauer, v, p); s.connect(f); f.connect(g); s.start(t, Math.random() * 0.7); s.stop(t + dauer * 1.5); }

  // ein Takt ab Zeit t; nr läuft durch, i = Schwung 0 … 1. In Häppchen (yield): ein voller Takt legt über 200 Klangbausteine an, auf
  // einmal wäre das alle gut zwei Sekunden ein kleiner Haker im Bild
  *takt(t, nr, i, st = this.s, T_ = this.dauer, S16 = this.s16, erster = this.erster) {      // Vorgaben gelten beim Planen: bis er dran ist, kann schon das nächste Stück gewählt sein
    const { form: F, melodie, schritte, kampf } = st, n = F.length, b = nr % n, runde = Math.floor(nr / n), k = F[b], zufall = () => 0.85 + 0.3 * Math.random();
    // Fläche: ein Klang über zwei Takte, wenn er gleich bleibt
    const neu = b % 2 === 0 || F[b - 1] !== k || nr === erster, lang = b % 2 === 0 && F[b + 1] === k; if (neu) this.flaeche(t, k, T_ * (lang ? 2 : 1) + 0.15, i, st);
    // Chor: jede zweite Runde nur angedeutet, dann bleibt Luft
    // Wiegenlied: die Dose spielt, dazu summt der Chor nur den ersten Ton jedes zweiten Takts. Hier und da fehlt ein Zahn
    if (st.wiege) { for (const [j, [s, m]] of melodie[b].entries()) if (j === 0 || Math.random() > 0.1) this.dose(t + s * S16, m, (0.07 + 0.012 * i) * zufall()); if (b % 2 === 0) this.stimme(t, melodie[b][0][1] - (runde % 2 ? 12 : 0), 0.034 * zufall()); if (i < 0.75) { this.holz(t, 0.05); this.holz(t + 5 * S16, 0.022, 1); this.holz(t + 6 * S16, 0.036); if (b % 2) this.holz(t + 11 * S16, 0.02, 1); } }
    const licht = !kampf && runde % 2 === 1; if (!st.wiege) for (const [j, [s, m]] of melodie[b].entries()) { if (licht && (j > 0 || b % 2)) continue; this.stimme(t + s * S16, m, (licht ? 0.034 : kampf ? 0.075 : 0.055) * zufall()); if (kampf) this.stimme(t + s * S16, m - 12, 0.05); }
    yield;
    if (kampf) {
      // Streicher treiben, Trommeln tragen; mit i kommen die kleinen Trommeln und das Blech
      for (let s = 0; s < 16; s++) { if (s % 4 === 3) yield; const z = FIGUR[s], m = z ? k[z] : k[0] + 12; if (i < 0.5 && !BETONT[s] && s % 2) continue; this.streich(t + s * S16, m, S16 * 1.1, (BETONT[s] ? 0.07 : 0.042) * (0.7 + 0.4 * i) * zufall(), i); }
      yield;
      for (const [s, v] of [[0, 1], [6, 0.72], [8, 0.5], [14, 0.62]]) this.trommel(t + s * S16, (0.13 + 0.07 * i) * v);
      if (i > 0.45) for (const [s, v] of b % 4 === 3 ? [[3, 0.6], [10, 0.5], [11, 0.6], [12, 0.75], [13, 0.8], [15, 0.9]] : [[3, 0.6], [11, 0.7], [12, 0.45]]) this.trommel(t + s * S16, 0.1 * v * (0.6 + 0.6 * i), 1);
      yield;
      if (b % 2 === 0) this.blech(t, k[0] < 36 ? k[0] + 12 : k[0], T_ * 1.8, 0.03 + 0.03 * i);
      yield;
      if (i > 0.75) for (const [m, pan] of [[k[4] + 12, -0.35], [k[3] + 12, 0.35]]) this.hoch(t, m, T_, pan, 0.02);
      return;
    }
    // Ein Herz unter dem Boden, solange es ruhig ist, und alle vier Takte ein Ton, der sich am Grundton reibt
    if (i <= 0.4) { this.trommel(t, 0.055); this.trommel(t + 3 * S16, 0.034); if (b % 4 === 2) { const m = k[0] < 36 ? k[0] + 12 : k[0]; for (const [q, p] of [[m + 13, -0.4], [m + 1, 0.4]]) this.hoch(t, q, T_ * 1.6, p, 0.011); } }
    if (i > 0.16 && schritte) { const laut = 0.032 + 0.022 * i; this.bass(t, k[0], T_ * 0.8, laut, i * 0.5); if (i > 0.45) this.bass(t + (schritte - 4) * S16, k[0], S16 * 3, laut * 0.7, i * 0.5); }
    yield;
    // Im Flug: Streicher in Achteln, erst leise und dunkel
    if (i > 0.28) for (let s = 0; s < schritte; s += i > 0.7 ? 1 : 2) { if (s && s % 4 === 0) yield; const auf = s % 4 === 0; this.streich(t + s * S16, k[1 + [0, 2, 1, 3][(s >> 1) % 4]] + (s % 8 === 6 ? 12 : 0), S16 * 1.3, (auf ? 0.036 : 0.022) * (0.5 + 0.6 * i) * zufall(), i * 0.8); }
    yield;
    // Herzschlag der Trommel, schneller Flug: dazu die kleine
    if (i > 0.4) { this.trommel(t, 0.09 + 0.06 * i); this.trommel(t + 3 * S16, 0.05 + 0.04 * i); if (i > 0.62) { this.trommel(t + (schritte - 6) * S16, 0.1 + 0.04 * i); for (const s of [schritte - 4, schritte - 2]) this.trommel(t + s * S16, 0.045 * i, 1); } }
    yield;
    if (i > 0.8) for (const [m, pan] of [[k[4] + 12, -0.35], [k[3] + 12, 0.35]]) this.hoch(t, m, T_, pan, 0.02);
  }
  // Hohe Streicher, lang gezogen
  hoch(t, m, d, pan, v) { const f = this.ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3000; const p = this.ac.createStereoPanner(); p.pan.value = pan; p.connect(this.aus); const h = this.ac.createGain(); h.gain.value = 0.6; p.connect(h); h.connect(this.hall); const g = this.huelle(t, 0.35, d - 0.35, 0.7, v, p); f.connect(g); for (const c of [-9, 0, 9]) this.osz('sawtooth', hz(m), t, t + d + 0.8, f, c); }
}

// ---------- Ablauf im Spiel ----------
let wahl = { an: true, laut: 0.6 }, S = null, tor = null, uhr = 0, naechster = 0, nr = 0, soll = 0, ist = 0, laufend = false, voraus = 9, zu = false, wunsch = 'wald';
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
    if (S.name !== wunsch) { S.stueck(wunsch); nr = 0; S.erster = 0; ist = soll; }
    ist += Math.max(-0.22, Math.min(0.34, soll - ist)); offen.push(S.takt(naechster, nr, Math.max(0, Math.min(1, ist)))); nr++; naechster += S.dauer;
  }
  if (offen.length && !laeuft) { laeuft = true; haeppchen(); }
}
export function musikEinstellen(w) { wahl = w; nachregeln(0.08); if (w.an) ticken(); }
// los (nach dem ersten Klick hörbar); imSpiel: kurz vorausplanen, damit der Schwung schnell ankommt. Vorher weit voraus, damit
// das Laden keine Lücken reißt. stueck = womit es anfängt
export function musikStart(imSpiel = false, stueck = wunsch) { wunsch = stueck; voraus = imSpiel ? 0.6 : 9; if (!laufend) { laufend = true; uhr = setInterval(ticken, 120); document.addEventListener('visibilitychange', () => { nachregeln(0.1); ticken(); }); } nachregeln(); }
// Schwung 0 … 1 (start.js, je Bild), Pause (gedämpft) und welches Stück gerade passt
export function musikSchwung(x, gedaempft, stueck = wunsch) { soll = x; wunsch = stueck; if (gedaempft !== zu) { zu = gedaempft; nachregeln(); } }
