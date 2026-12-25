// Finger-Steuerung für den Riesenkampf, für zwei Daumen im Querformat. Alles Übrige (Stick, Wischen, Pause) kommt aus touch.js.
// - Unten rechts liegen linkes und rechtes Seil nebeneinander: der Daumen dazwischen drückt beide zugleich.
// - Darüber Klingen und Gas. Vom Seil hinauf auf die Klingen wischen löst die Seile und schlägt sofort zu, ohne umzugreifen.
// - Der Daumen auf einem Seil-Knopf lenkt beim Ziehen weiter die Kamera.
// - Gas am Seil: Stick bis zum Anschlag (zweiseil.js), damit der rechte Daumen auf den Seilen bleiben kann.
import { Touch, ZEICHEN } from './touch.js?v=v0.16';
import { TOUCH } from './geraet.js?v=v0.16';

const svg = d => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;
Object.assign(ZEICHEN, { seilL: svg('M27 28L9 10M9 10l1 7M9 10l7 1M5 5l4 5'), seilR: svg('M5 28L23 10M23 10l-1 7M23 10l-7 1M27 5l-4 5'), hieb: svg('M5 27C15 25 24 17 27 5C19 10 9 16 5 27M8 8l4 4M4 14l4 2'), gas: svg('M16 4c5 6 8 9 8 14a8 8 0 0 1-16 0c0-3 2-5 4-7c0 3 1 4 2 5c2-4 2-8 2-12') });

export class KampfTouch extends Touch {
  constructor(eingabe) {
    super(eingabe); this.el.classList.add('kampf');
    for (const k of this.el.querySelectorAll('.k-sprung, .k-haken, .k-tempo')) k.remove();
    for (const [art, z] of [['seilL', ZEICHEN.seilL], ['seilR', ZEICHEN.seilR], ['hieb', ZEICHEN.hieb], ['sprung', ZEICHEN.sprung + ZEICHEN.gas]]) { const d = document.createElement('div'); d.className = 'knopf k-' + art; d.dataset.k = art; d.innerHTML = z; this.el.appendChild(d); }
    this.knoepfe = [...this.el.querySelectorAll('.knopf')].map(k => ({ el: k, art: k.dataset.k, x: 0, y: 0, r: 0 })); this.je = Object.fromEntries(this.knoepfe.map(k => [k.art, k]));
    this.messen();
  }
  // Knöpfe unter dem Finger: zwischen den Seilen zählen beide
  unter(x, y) {
    const k = this.knopfBei(x, y); if (!k) return [];
    if (k.art === 'seilL' || k.art === 'seilR') { const o = k.art === 'seilL' ? this.je.seilR : this.je.seilL; if (Math.hypot(x - o.x, y - o.y) / o.r < 1.42) return [k, o]; }
    return [k];
  }
  runter(ev) {
    const n = this.finger.size; super.runter(ev); const f = this.finger.get(ev.pointerId); if (!f || this.finger.size === n) return;
    if (f.art === 'knopf') { f.ks = this.unter(f.x, f.y); for (const k of f.ks) if (k !== f.k) { k.el.classList.add('an'); this.d.druck(k.art, this.S); } }
  }
  lassen(f, k) { if ([...this.finger.values()].some(a => a !== f && a.ks?.includes(k))) return; k.el.classList.remove('an'); this.d.lassen(k.art); }
  zieht(ev) {
    super.zieht(ev); const f = this.finger.get(ev.pointerId); if (!f?.ks || f.ks[0].art === 'pause') return;
    const h = this.je.hieb, seile = f.ks.some(k => k.art.startsWith('seil'));
    if (seile && Math.hypot(f.x - h.x, f.y - h.y) < h.r * 1.02) { for (const k of f.ks) this.lassen(f, k); f.ks = [h]; f.k = h; h.el.classList.add('an'); this.d.druck('hieb', this.S); }
    else if (seile) { // von einem Seil zum anderen oder in die Mitte rücken
      const neu = this.unter(f.x, f.y).filter(k => k.art.startsWith('seil')); if (neu.length && f.weg < 40) { for (const k of f.ks) if (!neu.includes(k)) this.lassen(f, k); for (const k of neu) if (!f.ks.includes(k)) { k.el.classList.add('an'); this.d.druck(k.art, this.S); } f.ks = neu; f.k = neu[0]; } }
  }
  hoch(ev, abgebrochen = false) { const f = this.finger.get(ev.pointerId); super.hoch(ev, abgebrochen); if (f?.ks) for (const k of f.ks) this.lassen(null, k); }
  bild(dt, S, kam, haken) {
    this.S = S; this.zuletztDa = this.e.touch; if (!this.e.touch) return;
    this.schauRuhe += dt; const schaut = this.schauRuhe < 0.45 || [...this.finger.values()].some(f => f.art === 'schau');
    kam.nachfuehren(dt, S, { an: TOUCH.folgt && this.e.gefangen && !schaut && !this.gelenkt, kraft: 0.8 });
    for (const q of haken.seiten || []) this.schalter(q.i ? 'zielR' : 'zielL', (q.i ? this.je.seilR : this.je.seilL).el, !!q.wahl || !!q.dran);
    this.schalter('luft', this.je.sprung.el, !S.amBoden); this.schalter('leer', this.je.sprung.el, !S.amBoden && haken.gas < 0.15); this.schalter('bereit', this.je.hieb.el, !!this.bereit);
  }
}
