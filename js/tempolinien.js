// Tempo-Strahlen und Rand-Unschärfe (M0b, Reel 279, Stil-Blatt Abschnitt 5).
// Regie-Blatt:
// - Der eine Moment: ab etwa 13 m/s „zieht die Welt“ an der Figur vorbei. Gezeichnete Strahlen schießen vom Bildrand zur Mitte,
//   der Rand verschwimmt leicht, die Bildmitte (Weg und Figur) bleibt scharf und frei.
// - Look: spitze Keile mit eisblauem Rand und weißem Kern (zwei harte Stufen, kein Verlauf), Farben aus farben.js.
// - Vorbereitung: ab 11 m/s einzelne Strahlen als Ankündigung, voll ab etwa 18 m/s.
// - Gezeichneter Takt: ein neuer Satz Strahlen 12-mal je Sekunde (gestuft wie Zeichentrick), dazwischen stehen sie still.
// - Blickführung: alle Strahlen zeigen zum Fluchtpunkt (Bildmitte), die inneren 42 % bleiben leer.
// - Barrierefreiheit: Stärke × Wackel-Regler (Halb = halb, Aus = nichts). Keine Helligkeitssprünge über das ganze Bild,
//   Deckkraft höchstens 0,55 (Blitze gedämpft: 0,3), damit der 12er-Takt nie als Lichtblitz wirkt.
import { FARBEN, rgba } from './farben.js?v=v0.10';
import { RUHE } from './ruhe.js?v=v0.10';

const TAKT = 1 / 12;
const AB = 11, VOLL = 20;           // m/s: Strahlen beginnen, volle Stärke
const UNSCHAERFE_AB = 13;           // m/s: Rand-Unschärfe beginnt
const INNEN = 0.42;                 // freier Kreis in der Mitte (Anteil der halben Bilddiagonale)

export class Tempolinien {
  constructor() {
    const c = this.c = document.createElement('canvas');
    c.id = 'tempolinien'; c.setAttribute('aria-hidden', 'true');
    Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '3' });
    document.body.appendChild(c);
    this.g = c.getContext('2d');
    // Rand-Unschärfe: Glas mit Unschärfe nur am Rand (Maske lässt die Mitte frei), zeichnet der Browser über dem Spielbild
    const u = this.u = document.createElement('div');
    u.id = 'tempoUnschaerfe'; u.setAttribute('aria-hidden', 'true');
    u.hidden = true;
    document.body.appendChild(u);
    this.t = 0; this.st = 0; this.leer = true; this.blurAlt = -1;
    this.unschaerfeAn = true;        // aus bei Grafik „leicht“ (start.js)
  }

  // tempo in m/s waagrecht; an = im Spiel (Maus gefangen)
  bild(dt, tempo, an = true) {
    const ruhe = Math.min(1, RUHE.wackelF);
    const ziel = an ? Math.max(0, Math.min(1, (tempo - AB) / (VOLL - AB))) * ruhe : 0;
    // weich hinein, schneller hinaus
    this.st += (ziel - this.st) * Math.min(1, dt * (ziel > this.st ? 5 : 9));
    this.unschaerfe(an ? Math.max(0, Math.min(1, (tempo - UNSCHAERFE_AB) / (VOLL + 2 - UNSCHAERFE_AB))) * ruhe : 0);
    const c = this.c, g = this.g;
    const w = Math.max(1, Math.round(innerWidth / 2)), h = Math.max(1, Math.round(innerHeight / 2));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.t = TAKT; }
    if (this.st < 0.02) { if (!this.leer) { g.clearRect(0, 0, w, h); this.leer = true; } return; }
    this.t += dt;
    if (this.t < TAKT && !this.leer) return;   // gezeichneter Takt: zwischen zwei Sätzen nichts ändern
    this.t = 0; this.leer = false;
    g.clearRect(0, 0, w, h);
    const mx = w / 2, my = h / 2, R = Math.hypot(mx, my);
    const n = Math.round(8 + 44 * this.st);
    const deck = (RUHE.sanft ? 0.3 : 0.55) * Math.min(1, 0.35 + this.st);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      // außen am Rand (über das Bild hinaus), Spitze zeigt nach innen; Länge wächst mit der Stärke
      const aussen = R * 1.02, spitze = R * (1 - (0.18 + Math.random() * 0.4) * (0.4 + 0.6 * this.st));
      const innen = Math.max(R * INNEN, spitze);
      const breite = (2 + Math.random() * 6) * (0.6 + 0.7 * this.st);
      const nx = -sa, ny = ca;
      const keil = (b, r0) => {
        g.beginPath();
        g.moveTo(mx + ca * aussen + nx * b, my + sa * aussen + ny * b);
        g.lineTo(mx + ca * aussen - nx * b, my + sa * aussen - ny * b);
        g.lineTo(mx + ca * r0, my + sa * r0);
        g.closePath(); g.fill();
      };
      g.fillStyle = rgba(FARBEN.wind.rand, deck * 0.8); keil(breite, innen);
      g.fillStyle = rgba(FARBEN.wind.kern, deck); keil(breite * 0.4, innen + (aussen - innen) * 0.25);
    }
  }

  unschaerfe(s) {
    if (!this.unschaerfeAn) s = 0;
    const px = Math.round(s * 4 * 4) / 4;    // bis 4 px, in Viertel-Schritten (kein ständiges Neusetzen)
    if (px === this.blurAlt) return;
    this.blurAlt = px;
    this.u.hidden = px <= 0;
    if (px > 0) this.u.style.setProperty('--unschaerfe', px + 'px');
  }
}
