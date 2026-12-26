// Tempo unten in der Mitte (Zahl und Reihe schräger Felder) und die große Ortszeile. Alles andere im Kampf: kampfanzeige.js.
import { W } from './werte.js?v=r0.3';

const FELDER = 18;
export class Anzeige {
  constructor({ steuerung, haken, laufwaende, schienen }) {
    Object.assign(this, { S: steuerung, haken, laufwaende, schienen });
    const $ = s => document.querySelector(s);
    this.el = { tempo: $('#tempo'), zahl: $('#tempo b'), best: $('#tempo small'), hinweis: $('#hinweis'), ort: $('#ort'), mitte: $('#fadenkreuz'), sprung: $('#kannSprung'), dash: $('#kannDash') };
    const reihe = $('#tempo .felder'); reihe.innerHTML = '<i></i>'.repeat(FELDER); this.felder = [...reihe.children];
    this.v = 0; this.best = 0; this.voll = -1; this.text = ''; this.stillT = 0; this.zustand = {};
  }
  // Ortszeile: großer Name mit Zeile darunter, blendet nach gut 3 s wieder aus
  ort(name, unter = '') { const o = this.el.ort; o.querySelector('b').textContent = name; o.querySelector('span').textContent = unter; o.classList.remove('da'); void o.offsetWidth; o.classList.add('da'); }
  schalter(k, el, an) { if (this.zustand[k] !== an) { this.zustand[k] = an; el.classList.toggle('an', an); } }

  bild(dt) {
    const S = this.S, vh = Math.hypot(S.v.x, S.v.z), v = S.haken || S.gleiten ? Math.hypot(vh, S.vy) : vh;
    this.v += (v - this.v) * Math.min(1, dt * 10); this.best = Math.max(this.best, vh);
    // Felder: bis zum Renntempo Mondlicht, darüber Orange
    const n = Math.min(FELDER, Math.round(this.v / W.hoechsttempo * FELDER)), grenze = Math.round(W.rennen / W.hoechsttempo * FELDER);
    if (n !== this.voll) { this.voll = n; this.felder.forEach((f, i) => { const k = i >= n ? '' : i < grenze ? 'ruhig' : 'heiss'; if (f.className !== k) f.className = k; }); this.schalter('schnell', this.el.tempo, n > grenze); }
    const t = String(Math.round(this.v)); if (t !== this.text) { this.text = t; this.el.zahl.textContent = t; }
    const b = 'Bestwert ' + this.best.toFixed(1).replace('.', ',') + ' m/s'; if (b !== this.bText) { this.bText = b; this.el.best.textContent = b; }
    this.stillT = this.v > 1.5 ? 0 : this.stillT + dt; if (this.zustand.still !== this.stillT > 2) { this.zustand.still = this.stillT > 2; this.el.tempo.classList.toggle('still', this.zustand.still); }
    const luft = !S.amBoden; this.schalter('sprung', this.el.sprung, !luft || !!S.luftSprung); this.schalter('dash', this.el.dash, (!luft || S.luftDashFrei !== false) && !(S.luftDashPause > 0));
    this.schalter('mitte', this.el.mitte, !!this.haken.ziel && !S.haken);
  }
}
