// Töne des Riesenkampfs, alle selbst erzeugt: Seil und Klinge hell und kurz, der Riese tief, hölzern und langsam.
// Gleicher Ausgang wie alle Effekt-Töne (klang.js). Entfernte Schritte sind leiser und dumpfer.
import { ausgang } from './klang.js?v=r0.5';
import { stoss, ton } from './bewegungston.js?v=r0.5';

const zuf = (a, b) => a + Math.random() * (b - a);
export class Kampfton {
  los(f) { const a = ausgang(); if (a && a.hoerbar) f(a, a.ac.currentTime); }
  schlag() { this.los((a, t) => { stoss(a, t, { q: 1.3, f0: 5200, f1: 900, att: 0.012, rel: 0.15, gain: 0.17 }); stoss(a, t + 0.03, { q: 5, f0: 7600, f1: 3000, att: 0.006, rel: 0.12, gain: 0.05 }); }); }
  // Schnitt in Holz und Fleisch des Waldes: Knack, dumpfer Körper, heller Nachklang. st 0 … 1
  treffer(st = 0.6) { this.los((a, t) => {
    stoss(a, t, { typ: 'highpass', q: 0.7, f0: 2400, f1: 1200, att: 0.001, rel: 0.05, gain: 0.34 }); ton(a, t, { f0: 150, f1: 42, zug: 0.13, att: 0.002, rel: 0.32 + st * 0.2, gain: 0.46 });
    for (let i = 0; i < 5; i++) stoss(a, t + 0.03 + i * 0.035 + zuf(0, 0.02), { q: 4, f0: zuf(500, 1500), f1: 300, att: 0.001, rel: 0.05, gain: 0.16 });
    ton(a, t + 0.02, { f0: 1480, att: 0.002, rel: 0.7, gain: 0.05 * (0.5 + st), teile: [[1, 1, 1], [2.41, 0.5, 0.6], [3.9, 0.25, 0.35]] }); }); }
  // Nasses Fleisch: reißender Schnitt, zähes Schmatzen, dann das Spritzen auf Holz und Erde. st 0 … 1, m = Größe des Requiems
  fleisch(st = 0.6, m = 1) { this.los((a, t) => { const tief = 1 / Math.sqrt(Math.max(0.4, m));
    stoss(a, t, { q: 1.6, f0: 2600 * tief, f1: 420 * tief, att: 0.004, rel: 0.13 + st * 0.08, gain: 0.3 * (0.5 + st * 0.5) }); ton(a, t, { f0: 96 * tief, f1: 38 * tief, zug: 0.16, att: 0.003, rel: 0.26, gain: 0.34 * st });
    for (let i = 0; i < 4 + Math.round(st * 5); i++) stoss(a, t + 0.05 + i * 0.042 + zuf(0, 0.03), { q: 5.5, f0: zuf(260, 620) * tief, f1: zuf(900, 1500) * tief, att: 0.012, rel: 0.05, gain: 0.15 * (0.5 + st * 0.5) });
    for (let i = 0; i < Math.round(st * 14); i++) stoss(a, t + 0.35 + zuf(0, 0.9) + i * 0.03, { q: 3, f0: zuf(900, 2300), f1: zuf(300, 600), att: 0.001, rel: 0.03, gain: zuf(0.02, 0.06) }); }); }
  // Etwas Schweres oder ein Stiefel in einer Lache
  platschen(st = 0.5) { this.los((a, t) => { stoss(a, t, { typ: 'lowpass', q: 1, f0: 1500, f1: 240, att: 0.004, rel: 0.16 + 0.2 * st, gain: 0.3 * st }); for (let i = 0; i < 9; i++) stoss(a, t + 0.04 + zuf(0, 0.32) * (0.5 + st), { q: 4, f0: zuf(700, 1900), f1: 300, att: 0.001, rel: 0.035, gain: 0.07 * st }); }); }
  abprall() { this.los((a, t) => { ton(a, t, { f0: 2100, f1: 1700, att: 0.001, rel: 0.4, gain: 0.08, teile: [[1, 1, 1], [1.52, 0.7, 0.7], [2.9, 0.4, 0.4]] }); stoss(a, t, { q: 1, f0: 900, f1: 300, att: 0.001, rel: 0.08, gain: 0.2 }); }); }
  tritt(weit) { const n = 1 / (1 + (weit / 32) ** 2); this.los((a, t) => { ton(a, t, { f0: 62, f1: 26, zug: 0.22, att: 0.004, rel: 0.7, gain: 0.55 * n }); stoss(a, t, { typ: 'lowpass', q: 0.7, f0: 420 + 700 * n, f1: 70, att: 0.004, rel: 0.45, gain: 0.42 * n }); if (n > 0.4) for (let i = 0; i < 4; i++) stoss(a, t + 0.1 + zuf(0, 0.35), { q: 3, f0: zuf(300, 900), f1: 200, att: 0.001, rel: 0.04, gain: 0.05 }); }); }
  // Holz unter Last, vor jedem Angriff
  knarren(dauer = 0.8, tief = 1) { this.los((a, t) => { const n = Math.round(dauer * 17); for (let i = 0; i < n; i++) { const u = i / n; stoss(a, t + u * dauer + zuf(0, 0.03), { q: 9, f0: (150 + 190 * u) * tief * zuf(0.93, 1.07), f1: 130 * tief, att: 0.002, rel: 0.055, gain: 0.3 * (0.35 + 0.65 * u) }); } ton(a, t, { f0: 58 * tief, f1: 84 * tief, zug: dauer, att: dauer * 0.6, rel: 0.25, gain: 0.13, art: 'triangle' }); }); }
  wucht() { this.los((a, t) => { stoss(a, t, { typ: 'lowpass', q: 0.8, f0: 260, f1: 1100, att: 0.16, rel: 0.4, gain: 0.34 }); }); }
  // Atem durch den hohlen Stamm: viele tiefe, leicht verstimmte Stimmen, die sich reiben
  droehnen(dauer = 2.4) { this.los((a, t) => {
    for (const [f, g, p] of [[55, 0.2, 0], [58.4, 0.17, -0.5], [82.6, 0.13, 0.5], [87.1, 0.1, -0.3], [116.5, 0.07, 0.3], [174.8, 0.035, 0]]) ton(a, t + zuf(0, 0.05), { f0: f * 0.82, f1: f, zug: 0.7, att: 0.35, rel: dauer, gain: g, art: 'sawtooth', pan: p });
    stoss(a, t, { q: 0.7, f0: 240, f1: 420, att: 0.4, rel: dauer * 0.9, gain: 0.3 }); stoss(a, t + 0.1, { q: 7, f0: 700, f1: 520, att: 0.5, rel: dauer * 0.7, gain: 0.07 }); }); }
  verletzt() { this.los((a, t) => { stoss(a, t, { typ: 'lowpass', q: 0.9, f0: 1500, f1: 160, att: 0.002, rel: 0.22, gain: 0.5 }); ton(a, t, { f0: 110, f1: 46, zug: 0.2, att: 0.002, rel: 0.35, gain: 0.45 }); }); }
  gas() { this.los((a, t) => { stoss(a, t, { q: 0.8, f0: 3800, f1: 900, att: 0.004, rel: 0.24, gain: 0.24 }); ton(a, t, { f0: 190, f1: 70, zug: 0.09, att: 0.002, rel: 0.12, gain: 0.13 }); }); }
  zischen() { this.los((a, t) => stoss(a, t, { q: 0.6, f0: zuf(2600, 3400), f1: 2200, att: 0.03, rel: 0.1, gain: 0.045 })); }
  bereit() { this.los((a, t) => ton(a, t, { f0: 988, att: 0.004, rel: 0.16, gain: 0.035, teile: [[1, 1, 1], [2, 0.4, 0.5]] })); }
  herz() { this.los((a, t) => { for (const d of [0, 0.2]) ton(a, t + d, { f0: 66, f1: 40, zug: 0.08, att: 0.006, rel: 0.16, gain: d ? 0.2 : 0.3 }); }); }
  // Faust von innen gegen Holz, und wer wieder Luft bekommt
  klopfen(n = 1) { this.los((a, t) => { ton(a, t, { f0: 176, f1: 92, zug: 0.05, att: 0.001, rel: 0.13, gain: 0.34 * n }); stoss(a, t, { q: 2.2, f0: 620, f1: 260, att: 0.001, rel: 0.06, gain: 0.2 * n }); }); }
  atem(st = 1) { this.los((a, t) => { stoss(a, t, { q: 1.1, f0: 900, f1: 2600, att: 0.42, rel: 0.2, gain: 0.16 * st }); stoss(a, t + 0.85, { q: 0.9, f0: 1500, f1: 620, att: 0.08, rel: 0.6, gain: 0.09 * st }); stoss(a, t + 1.7, { q: 1.1, f0: 800, f1: 2000, att: 0.3, rel: 0.2, gain: 0.09 * st }); }); }
  // Aus einem der Säcke: jemand stöhnt durch zugenähte Haut. nah 0 … 1, pan = Seite
  klage(nah = 1, pan = 0) { this.los((a, t) => { const f = zuf(105, 205), d = zuf(0.7, 1.5); ton(a, t, { f0: f, f1: f * zuf(0.78, 0.94), zug: d, att: 0.22, rel: d, gain: 0.05 * nah, art: 'triangle', pan, teile: [[1, 1, 1], [2.02, 0.5, 0.8], [3.05, 0.22, 0.6]] }); stoss(a, t, { q: 3.4, f0: 420, f1: 300, att: 0.25, rel: d, gain: 0.05 * nah }); if (Math.random() < 0.5) for (let i = 0; i < 3; i++) stoss(a, t + d + 0.3 + i * 0.27, { q: 2.6, f0: 520, f1: 900, att: 0.1, rel: 0.09, gain: 0.03 * nah }); }); }
  // Knochen brechen zwischen Zähnen aus Holz, dazwischen schmatzt es. m = Größe des Requiems
  kauen(m = 1, nah = 1) { this.los((a, t) => { const tief = 1 / Math.sqrt(Math.max(0.4, m)); for (let i = 0; i < 4; i++) { const u = t + zuf(0, 0.12) + i * 0.05; stoss(a, u, { typ: 'highpass', q: 1.2, f0: zuf(1500, 3200) * tief, f1: 700, att: 0.001, rel: 0.028, gain: 0.26 * nah }); ton(a, u, { f0: zuf(190, 330) * tief, f1: 90 * tief, zug: 0.03, att: 0.001, rel: 0.05, gain: 0.16 * nah }); } }); this.fleisch(0.35 * nah, m); }
  schrei(nah = 1) { this.los((a, t) => { const f = zuf(300, 390); for (const [g, v] of [[1, 0.09], [1.013, 0.07]]) ton(a, t, { f0: f * g, f1: f * g * 0.62, zug: 0.9, att: 0.05, rel: 0.75, gain: v * nah, art: 'sawtooth', teile: [[1, 1, 1], [2, 0.5, 0.8]] }); stoss(a, t, { q: 2.6, f0: 1250, f1: 800, att: 0.05, rel: 0.7, gain: 0.13 * nah }); }); }
  // Leute rennen um ihr Leben: zwei, drei Stimmen durcheinander, dazu Schritte im Schlamm. pan = Seite
  panik(nah = 1, pan = 0) { if (nah < 0.06) return; this.los((a, t) => { for (let i = 0; i < 2 + Math.round(Math.random()); i++) { const u = t + i * zuf(0.12, 0.4), f = zuf(230, 430), d = zuf(0.25, 0.7); ton(a, u, { f0: f, f1: f * zuf(1.15, 1.4), zug: d * 0.4, att: 0.03, rel: d, gain: 0.05 * nah, art: 'sawtooth', pan: Math.max(-1, Math.min(1, pan + zuf(-0.3, 0.3))), teile: [[1, 1, 1], [2, 0.45, 0.8]] }); stoss(a, u, { q: 3, f0: zuf(900, 1500), f1: 800, att: 0.03, rel: d, gain: 0.06 * nah }); } for (let i = 0; i < 7; i++) stoss(a, t + i * 0.13 + zuf(0, 0.05), { typ: 'lowpass', q: 1, f0: 700, f1: 200, att: 0.002, rel: 0.05, gain: 0.06 * nah }); }); }
  // Stoff und Sehnen reißen, lang gezogen
  reissen(nah = 1) { if (nah < 0.05) return; this.los((a, t) => { for (let i = 0; i < 11; i++) { const u = i / 11; stoss(a, t + u * 0.42 + zuf(0, 0.03), { q: 2.4, f0: 1500 + 1900 * u, f1: 700, att: 0.002, rel: 0.04, gain: 0.17 * nah * (0.4 + u) }); } stoss(a, t + 0.4, { typ: 'lowpass', q: 1, f0: 900, f1: 120, att: 0.003, rel: 0.22, gain: 0.34 * nah }); ton(a, t + 0.4, { f0: 130, f1: 46, zug: 0.1, att: 0.002, rel: 0.2, gain: 0.26 * nah }); }); }
  // Es schluckt: ein tiefer Kloß wandert den Hals hinunter
  schlucken(m = 1, nah = 1) { this.los((a, t) => { const tief = 1 / Math.sqrt(Math.max(0.4, m)); ton(a, t, { f0: 150 * tief, f1: 58 * tief, zug: 0.3, att: 0.05, rel: 0.24, gain: 0.32 * nah }); stoss(a, t + 0.04, { q: 6, f0: 320 * tief, f1: 1150 * tief, att: 0.1, rel: 0.1, gain: 0.18 * nah }); stoss(a, t + 0.42, { q: 1.2, f0: 420, f1: 180, att: 0.12, rel: 0.5, gain: 0.14 * nah }); }); }
  // Ein Fuß, und darunter war jemand
  zerdruecken(nah = 1) { this.los((a, t) => { for (let i = 0; i < 5; i++) stoss(a, t + i * 0.018, { typ: 'highpass', q: 1, f0: zuf(1400, 2600), f1: 700, att: 0.001, rel: 0.03, gain: 0.2 * nah }); stoss(a, t, { typ: 'lowpass', q: 1, f0: 1300, f1: 140, att: 0.003, rel: 0.3, gain: 0.4 * nah }); }); this.platschen(0.8 * nah); }
  // Der Baum gibt frei, was in ihm lag: offener Klang, der steigt
  erloest() { this.los((a, t) => { [50, 57, 62, 69, 74, 77, 81].forEach((m, i) => ton(a, t + i * 0.16, { f0: 440 * 2 ** ((m - 69) / 12), att: 0.5, rel: 3.6, gain: 0.06, teile: [[1, 1, 1], [2, 0.25, 0.7]], pan: (i % 3 - 1) * 0.5 })); }); }
  verloren() { this.los((a, t) => { [50, 49, 45].forEach((m, i) => ton(a, t + i * 0.32, { f0: 440 * 2 ** ((m - 69) / 12), att: 0.05, rel: 1.6, gain: 0.12, art: 'triangle' })); }); }
}
