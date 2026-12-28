// Blut auf dem Bild: Spritzer, die nach einem nahen Schnitt am Rand landen und hinunterlaufen, und Adern, die bei wenig Leben vom Rand
// hereinwachsen. Alles wird einmal beim Laden gemalt; im Spiel bewegen sich nur Lage und Deckkraft. Die Mitte bleibt immer frei.
import { PALETTE, rgba } from './farben.js?v=r0.7';
import { RUHE } from './ruhe.js?v=r0.7';

const zuf = (a, b) => a + Math.random() * (b - a), [HELL, MITTE, DUNKEL] = PALETTE.blut;
const leinwand = (b, h = b) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return [c, c.getContext('2d')]; };

// Ein Spritzer: Kern mit Fingern in eine Richtung, Nebentropfen, zwei bis vier Läufe nach unten
function spritzer(B = 256) {
  const [c, g] = leinwand(B), m = B * 0.5, y0 = B * 0.38, w0 = zuf(0, 6.283);
  const fleck = (x, y, r, z = 11) => { g.beginPath(); const p = Array.from({ length: z }, () => zuf(0.72, 1.2)); for (let i = 0; i <= z; i++) { const a = i / z * 6.283, b = (i + 0.5) / z * 6.283, q = p[i % z] * r, k = (p[i % z] + p[(i + 1) % z]) / 2 * r; if (!i) g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else g.quadraticCurveTo(x + Math.cos(a) * q, y + Math.sin(a) * q, x + Math.cos(b) * k, y + Math.sin(b) * k); } g.fill(); };
  g.fillStyle = MITTE; const R = B * zuf(0.1, 0.17); fleck(m, y0, R, 14);
  for (let i = 0; i < 16; i++) { const a = w0 + zuf(-1.5, 1.5) * (i % 4 ? 1 : 2), l = R * zuf(1, 2.7), r = R * zuf(0.05, 0.2); g.lineWidth = r * 1.1; g.strokeStyle = MITTE; g.lineCap = 'round'; g.beginPath(); g.moveTo(m, y0); g.quadraticCurveTo(m + Math.cos(a) * l * 0.6, y0 + Math.sin(a) * l * 0.6 + 4, m + Math.cos(a) * l, y0 + Math.sin(a) * l); if (l < R * 1.8) g.stroke(); fleck(m + Math.cos(a) * l, y0 + Math.sin(a) * l, r, 7); }
  for (let i = 0; i < 26; i++) { const a = w0 + zuf(-2.2, 2.2), l = R * zuf(1.4, 3), r = zuf(0.8, 4.5); fleck(m + Math.cos(a) * l, y0 + Math.sin(a) * l, r, 6); }
  for (let i = 0, n = 2 + Math.floor(zuf(0, 3)); i < n; i++) { const x = m + zuf(-0.75, 0.75) * R, l = B * zuf(0.18, 0.5), b = zuf(2.2, 5); g.beginPath(); g.moveTo(x - b, y0); g.quadraticCurveTo(x - b * 0.45, y0 + l * 0.5, x - b * 0.6, y0 + l); g.arc(x, y0 + l, b * 0.95, Math.PI, 0, true); g.quadraticCurveTo(x + b * 0.45, y0 + l * 0.5, x + b, y0); g.fill(); }
  // Dicke: innen dunkler, oben links ein nasser Schein
  g.globalCompositeOperation = 'source-atop'; let v = g.createRadialGradient(m, y0 + 6, R * 0.2, m, y0, R * 1.5); v.addColorStop(0, rgba(DUNKEL, 0.8)); v.addColorStop(1, rgba(DUNKEL, 0)); g.fillStyle = v; g.fillRect(0, 0, B, B);
  g.fillStyle = rgba(HELL, 0.55); for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(m + zuf(-0.8, 0.5) * R, y0 + zuf(-0.9, 0.2) * R, R * zuf(0.05, 0.2), R * zuf(0.02, 0.06), zuf(-0.7, 0.2), 0, 6.283); g.fill(); }
  return c;
}
// Adern vom Rand zur Mitte hin
function adern(b, h) {
  const [c, g] = leinwand(b, h), ast = (x, y, a, d, l) => { for (let i = 0; i < l; i++) { const s = zuf(5, 10), nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s; g.lineWidth = d; g.strokeStyle = rgba(i % 3 ? MITTE : HELL, 0.75); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += zuf(-0.45, 0.45); d *= 0.93; if (d < 0.5) return; if (Math.random() < 0.2) ast(x, y, a + (Math.random() < 0.5 ? -1 : 1) * zuf(0.5, 1), d * 0.7, l * 0.55); } };
  g.lineCap = 'round'; for (let i = 0; i < 34; i++) { const u = Math.random(), s = i % 4, x = s === 0 ? 0 : s === 1 ? b : u * b, y = s === 2 ? 0 : s === 3 ? h : u * h; ast(x, y, Math.atan2(h / 2 - y, b / 2 - x) + zuf(-0.5, 0.5), zuf(1.8, 4.2), 7 + Math.floor(zuf(0, 7))); }
  return c;
}

export class Blutbild {
  constructor(ziel) {
    this.el = document.createElement('div'); this.el.className = 'blutbild'; ziel.prepend(this.el); const a = adern(640, 296); a.className = 'adern'; this.el.appendChild(a); this.a = a;
    this.S = Array.from({ length: 7 }, () => { const c = spritzer(); c.className = 'spritz'; this.el.appendChild(c); return c; }); this.i = 0; this.stand = -1;
  }
  // st 0 … 1: so viele landen auf dem Bild
  spritzen(st = 0.5) {
    if (RUHE.blut === 'wenig') return; const n = Math.round(1 + st * 4);
    for (let k = 0; k < n; k++) {
      const c = this.S[this.i++ % this.S.length], w = zuf(0, 6.283), x = 50 + Math.cos(w) * zuf(36, 56), y = 42 + Math.sin(w) * zuf(30, 48), g = zuf(26, 54) * (0.7 + 0.5 * st);
      c.style.cssText = `left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${g.toFixed(0)}vmin;height:${g.toFixed(0)}vmin;--w:${zuf(-14, 14).toFixed(0)}deg;--s:${Math.random() < 0.5 ? -1 : 1};--l:${zuf(5, 13).toFixed(1)}vmin;animation-delay:${(k * 0.03).toFixed(2)}s;animation-duration:${zuf(2, 3.4).toFixed(2)}s`;
      c.classList.remove('da'); void c.offsetWidth; c.classList.add('da');
    }
  }
  leer() { for (const c of this.S) c.classList.remove('da'); }
  // Leben 0 … 4
  leben(n) { if (n === this.stand) return; this.stand = n; this.a.style.setProperty('--a', n <= 0 ? 1 : n === 1 ? 0.8 : n === 2 ? 0.3 : 0); this.a.classList.toggle('puls', n === 1); }
}
