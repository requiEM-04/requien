// Finger-Steuerung für den Riesenkampf, für zwei Daumen im Querformat. Stick, Wischen und Pause kommen aus touch.js.
// - Unten rechts ein großer Knopf „Seil“: halten wirft beide Haken in Flugrichtung und greift von selbst nach. Wer die Seile einzeln
//   führen will, stellt „Seil-Knopf: Links und rechts“ ein (body.zwei-seile), der Daumen dazwischen drückt dann beide.
// - Darüber die Klingen, daneben Springen und Gas. Zwischen Seil und Gas gedrückt zählt beides.
// - Vom Seil hinauf auf die Klingen wischen löst die Seile und schlägt sofort zu, ohne umzugreifen.
// - Gelenkt wird links: der Stick biegt den Flug und dreht den Blick mit. Wischen geht immer, auch mit dem Daumen auf einem Knopf.
// - Oben rechts „Blick“: dreht zum Requiem oder zum nächsten Ziel.
import { Touch, ZEICHEN } from './touch.js?v=r0.3';
import { TOUCH } from './geraet.js?v=r0.3';

const svg = d => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;
Object.assign(ZEICHEN, {
  seil: svg('M16 29V15M16 15C16 10 10 11 7 5M16 15C16 10 22 11 25 5M7 5l-1 6M7 5l6 1M25 5l1 6M25 5l-6 1'),
  seilL: svg('M27 28L9 10M9 10l1 7M9 10l7 1M5 5l4 5'), seilR: svg('M5 28L23 10M23 10l-1 7M23 10l-7 1M27 5l-4 5'),
  hieb: svg('M5 27C15 25 24 17 27 5C19 10 9 16 5 27M8 8l4 4M4 14l4 2'), gas: svg('M16 4c5 6 8 9 8 14a8 8 0 0 1-16 0c0-3 2-5 4-7c0 3 1 4 2 5c2-4 2-8 2-12'),
  blick: svg('M4 16C9 8 23 8 28 16C23 24 9 24 4 16M16 12.500l3.500 3.500l-3.500 3.500l-3.500-3.500z'),
});
const SEILE = ['seil', 'seilL', 'seilR'];

export class KampfTouch extends Touch {
  constructor(eingabe) {
    super(eingabe); this.el.classList.add('kampf');
    for (const k of this.el.querySelectorAll('.k-sprung, .k-haken, .k-tempo')) k.remove();
    for (const [art, z] of [['seil', ZEICHEN.seil], ['seilL', ZEICHEN.seilL], ['seilR', ZEICHEN.seilR], ['hieb', ZEICHEN.hieb], ['sprung', ZEICHEN.sprung + ZEICHEN.gas], ['blick', ZEICHEN.blick]]) { const d = document.createElement('div'); d.className = 'knopf k-' + art; d.dataset.k = art; d.innerHTML = z; this.el.appendChild(d); }
    this.knoepfe = [...this.el.querySelectorAll('.knopf')].map(k => ({ el: k, art: k.dataset.k, x: 0, y: 0, r: 0 })); this.je = Object.fromEntries(this.knoepfe.map(k => [k.art, k]));
    this.messen();
  }
  // Der Knopf am Rand (Pause, Blick) zählt nur, wenn man ihn trifft; die großen rechts unten auch knapp daneben
  knopfBei(x, y) { const k = super.knopfBei(x, y); return k && (k.art === 'pause' || k.art === 'blick') && Math.hypot(x - k.x, y - k.y) > k.r * 1.15 ? null : k; }
  // Knöpfe unter dem Finger: zwischen zwei Seilen und zwischen Seil und Gas zählen beide
  unter(x, y) {
    const k = this.knopfBei(x, y); if (!k) return [];
    const nah = (n, f) => { const o = this.je[n]; return o && o !== k && o.r && Math.hypot(x - o.x, y - o.y) / o.r < f ? [o] : []; };
    if (k.art === 'seilL') return [k, ...nah('seilR', 1.42)]; if (k.art === 'seilR') return [k, ...nah('seilL', 1.42)];
    if (k.art === 'seil') return [k, ...nah('sprung', 1.3)]; if (k.art === 'sprung') return [k, ...nah('seil', 1.22)];
    return [k];
  }
  messen() { super.messen(); this.gemessen = document.body.className; }
  runter(ev) {
    if (this.gemessen !== document.body.className) this.messen();   // Knöpfe wechseln mit der Einstellung
    const n = this.finger.size; super.runter(ev); const f = this.finger.get(ev.pointerId); if (!f || this.finger.size === n) return;
    if (f.art === 'knopf') { f.ks = this.unter(f.x, f.y); if (!f.ks.includes(f.k)) f.ks.unshift(f.k); for (const k of f.ks) if (k !== f.k) { k.el.classList.add('an'); this.d.druck(k.art, this.S); } if (f.k.art === 'blick') this.hinsehen = true; }
  }
  lassen(f, k) { if ([...this.finger.values()].some(a => a !== f && a.ks?.includes(k))) return; k.el.classList.remove('an'); this.d.lassen(k.art); }
  zieht(ev) {
    super.zieht(ev); const f = this.finger.get(ev.pointerId); if (!f?.ks || !f.ks[0] || f.ks[0].art === 'pause') return;
    const h = this.je.hieb, seile = f.ks.some(k => SEILE.includes(k.art));
    if (seile && Math.hypot(f.x - h.x, f.y - h.y) < h.r * 1.02) { for (const k of f.ks) this.lassen(f, k); f.ks = [h]; f.k = h; h.el.classList.add('an'); this.d.druck('hieb', this.S); }
    else if (seile && f.weg < 40) { // von einem Seil zum anderen, in die Mitte oder zum Gas rücken
      const neu = this.unter(f.x, f.y).filter(k => SEILE.includes(k.art) || k.art === 'sprung'); if (neu.some(k => SEILE.includes(k.art))) { for (const k of f.ks) if (!neu.includes(k)) this.lassen(f, k); for (const k of neu) if (!f.ks.includes(k)) { k.el.classList.add('an'); this.d.druck(k.art, this.S); } f.ks = neu; f.k = neu[0]; } }
  }
  hoch(ev, abgebrochen = false) { const f = this.finger.get(ev.pointerId); super.hoch(ev, abgebrochen); if (f?.ks) for (const k of f.ks) this.lassen(null, k); }
  alleLos() { super.alleLos(); this.hinsehen = false; }
  bild(dt, S, kam, haken) {
    this.S = S; this.zuletztDa = this.e.touch; if (!this.e.touch) return;
    this.schauRuhe += dt; const schaut = this.schauRuhe < 0.45 || [...this.finger.values()].some(f => f.art === 'schau'), frei = TOUCH.folgt && this.e.gefangen && !schaut && !this.gelenkt;
    this.schaut = schaut;
    kam.nachfuehren(dt, S, { an: frei, kraft: 1.1 }); kam.mitlenken(dt, S, this.e.achse.x, frei);
    const [l, r] = (haken.seiten || []).map(q => !!q.wahl || !!q.dran);
    this.schalter('zielL', this.je.seilL.el, l); this.schalter('zielR', this.je.seilR.el, r); this.schalter('ziel', this.je.seil.el, l || r);
    this.schalter('luft', this.je.sprung.el, !S.amBoden); this.schalter('leer', this.je.sprung.el, !S.amBoden && haken.gas < 0.15); this.schalter('bereit', this.je.hieb.el, !!this.bereit); this.schalter('wartet', this.je.hieb.el, !!this.wartet);
  }
}
