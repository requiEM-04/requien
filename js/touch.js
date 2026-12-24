// Touch-Steuerung für zwei Daumen. Ziel: der Schwung reißt nie ab, weil ein Finger umgreifen muss.
// - Links: der Stick entsteht dort, wo der Daumen aufsetzt, und wandert mit, wenn man weiter zieht. Leicht = laufen, weit = rennen
//   (keine eigene Renntaste).
// - Rechts: wischen schaut um. Auch wer einen Knopf hält, kann mit demselben Daumen weiterwischen: Haken halten und dabei schon
//   den nächsten Anker suchen.
// - Drei Knöpfe: Springen, Haken (halten), und einer für Slide am Boden und Dash in der Luft. Bleibt er bis zur Landung
//   gedrückt, geht es dort gleich in den Slide (wie C auf der Tastatur).
// - Die Kamera dreht von selbst sanft in die Laufrichtung, solange man nicht wischt (Einstellung „Kamera folgt“).
// Die Knöpfe drücken dieselben Tasten wie die Tastatur (eingabe.js), der Stick geht als Achse hinein. Mehr weiß das Spiel nicht.
import { TOUCH } from './geraet.js?v=v0.12';

const svg = d => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;
export const ZEICHEN = {
  sprung: svg('M7 17l9-9 9 9M7 25l9-9 9 9'),
  haken: svg('M16 3v9M16 12a7 7 0 1 0 7 7M23 19l-4-2M23 19l3-4'),
  slide: svg('M4 27h24M5 6l11 13h10M21 14l5 5-5 5'),
  dash: svg('M6 7l9 9-9 9M16 7l9 9-9 9'),
};
const WEG = 56, TOT = 0.14, VOLL = 0.82;   // px bis zum Anschlag; darunter Stillstand, darüber Renntempo (Anteile)
const TIPP_TAKTE = 7;                       // Schritte: so lange zählt ein kurzer Sprung-Tipp mindestens als gehalten
const KNOPF_RUHE = 8;                       // px: so weit darf der Daumen auf einem Knopf wackeln, ohne die Kamera zu drehen
const winkel = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Touch {
  constructor(eingabe) {
    this.e = eingabe;
    const el = this.el = document.createElement('div'); el.id = 'touch';
    el.innerHTML = `<div class="stick"><i></i></div>
      <div class="knopf k-sprung" data-k="sprung">${ZEICHEN.sprung}</div>
      <div class="knopf k-haken" data-k="haken">${ZEICHEN.haken}</div>
      <div class="knopf k-tempo" data-k="tempo">${ZEICHEN.slide}${ZEICHEN.dash}</div>
      <div class="knopf k-pause" data-k="pause" role="button" aria-label="Pause"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 9v14M20 9v14"/></svg></div>`;
    document.body.appendChild(el);
    this.stick = el.querySelector('.stick'); this.nadel = this.stick.firstElementChild;
    this.knoepfe = [...el.querySelectorAll('.knopf')].map(k => ({ el: k, art: k.dataset.k, x: 0, y: 0, r: 0 }));
    this.finger = new Map(); this.gehalten = new Map(); this.zustand = {};
    this.schauRuhe = 9; this.rate = 0; this.S = null;
    el.addEventListener('pointerdown', e => this.runter(e));
    el.addEventListener('pointermove', e => this.zieht(e));
    el.addEventListener('pointerup', e => this.hoch(e));
    el.addEventListener('pointercancel', e => this.hoch(e, true));
    // Safari: ohne das kommen Lupe, Doppeltipp-Zoom und nachgemachte Mausklicks dazwischen
    for (const typ of ['touchstart', 'touchmove', 'touchend']) el.addEventListener(typ, e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    new ResizeObserver(() => this.messen()).observe(el);
  }

  // Lage der Knöpfe (die Ränder kommen aus dem CSS, samt Kamera-Aussparung)
  messen() { for (const k of this.knoepfe) { const r = k.el.getBoundingClientRect(); k.x = r.left + r.width / 2; k.y = r.top + r.height / 2; k.r = r.width / 2; } }
  knopfBei(x, y) {
    let best = null, wert = 1.3;   // großzügig: bis 30 % neben dem Rand zählt noch, der nächste Knopf gewinnt
    for (const k of this.knoepfe) { if (!k.r) continue; const d = Math.hypot(x - k.x, y - k.y) / k.r; if (d < wert) { wert = d; best = k; } }
    return best;
  }

  runter(ev) {
    if (ev.pointerType === 'mouse' || !this.e.touch) return;
    try { this.el.setPointerCapture(ev.pointerId); } catch (e) { /* Finger schon wieder weg */ }
    const x = ev.clientX, y = ev.clientY, f = { x, y, t: ev.timeStamp, art: 'schau', weg: 0 }, k = this.knopfBei(x, y);
    if (k) { f.art = 'knopf'; f.k = k; k.el.classList.add('an'); this.druck(k.art); }
    else if (x < this.el.clientWidth * 0.45 && ![...this.finger.values()].some(a => a.art === 'stick')) {
      f.art = 'stick'; f.bx = x; f.by = y; this.stick.classList.add('an'); this.stickZeigen(f);
    }
    this.finger.set(ev.pointerId, f);
  }

  zieht(ev) {
    const f = this.finger.get(ev.pointerId); if (!f) return;
    const x = ev.clientX, y = ev.clientY, dx = x - f.x, dy = y - f.y, dt = Math.max(1, ev.timeStamp - f.t);
    f.x = x; f.y = y; f.t = ev.timeStamp;
    if (f.art === 'stick') {
      // über den Anschlag hinaus gezogen: der Mittelpunkt kommt mit, so geht auch eine Kehre sofort
      const l = Math.hypot(x - f.bx, y - f.by); if (l > WEG) { f.bx = x - (x - f.bx) / l * WEG; f.by = y - (y - f.by) / l * WEG; }
      this.stickZeigen(f); return;
    }
    if (f.k?.art === 'pause') return;
    if (f.art === 'knopf' && f.weg < KNOPF_RUHE) { f.weg += Math.hypot(dx, dy); return; }
    // langsam wischen zielt genau, schnell wischen dreht weit
    const g = 2.1 + Math.min(1.7, Math.hypot(dx, dy) / dt * 0.9);
    this.e.dx += dx * g; this.e.dy += dy * g * 0.8; this.schauRuhe = 0;
  }

  hoch(ev, abgebrochen = false) {
    const f = this.finger.get(ev.pointerId); if (!f) return;
    this.finger.delete(ev.pointerId);
    if (f.art === 'stick') this.stickWeg();
    if (f.k) {
      if (![...this.finger.values()].some(a => a.k === f.k)) { f.k.el.classList.remove('an'); this.lassen(f.k.art); }
      // Pause erst beim Loslassen, sonst landet der Finger auf dem Menü darunter
      if (f.k.art === 'pause' && !abgebrochen) this.e.loesen();
    }
  }

  stickZeigen(f) {
    const dx = f.x - f.bx, dy = f.y - f.by, l = Math.hypot(dx, dy), r = Math.min(1, l / WEG), A = this.e.achse;
    const m = r < TOT ? 0 : r >= VOLL ? 1 : 0.3 + (r - TOT) / (VOLL - TOT) * 0.25;
    A.x = l ? dx / l * m : 0; A.y = l ? -dy / l * m : 0;
    this.stick.style.transform = `translate(${f.bx.toFixed(1)}px, ${f.by.toFixed(1)}px)`;
    this.nadel.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    this.schalter('rennt', this.stick, m === 1);
  }
  stickWeg() { this.e.achse.x = this.e.achse.y = 0; this.stick.classList.remove('an'); this.stick.style.transform = this.nadel.style.transform = ''; this.schalter('rennt', this.stick, false); }

  // Knopf → Tasten
  druck(art) {
    const S = this.S;
    if (art === 'sprung') this.taste('Space');
    else if (art === 'haken') this.taste('KeyE');
    else if (art === 'tempo') {
      this.taste('KeyC');
      if (S && !S.amBoden && !S.haken && !S.wand && !S.gleiten) this.e.gedrueckt.add('ShiftLeft');   // in der Luft: Dash
    }
  }
  lassen(art) { const c = { sprung: 'Space', haken: 'KeyE', tempo: 'KeyC' }[art]; if (!c) return; const h = this.gehalten.get(c); if (c === 'Space' && h && h.n < TIPP_TAKTE) h.los = true; else this.tasteLos(c); }
  taste(c) { this.e.unten.add(c); this.e.gedrueckt.add(c); this.gehalten.set(c, { n: 0, los: false }); }
  tasteLos(c) { if (!this.gehalten.delete(c)) return; if (this.e.unten.delete(c)) this.e.losgelassen.add(c); }
  // je Schritt: kurze Tipps auslaufen lassen
  schritt() { for (const [c, h] of this.gehalten) if (++h.n >= TIPP_TAKTE && h.los) this.tasteLos(c); }

  // Pause, Anruf, App-Wechsel: nichts bleibt gedrückt
  alleLos() { for (const c of [...this.gehalten.keys()]) this.tasteLos(c); for (const k of this.knoepfe) k.el.classList.remove('an'); this.finger.clear(); this.stickWeg(); this.rate = 0; }

  schalter(k, el, an) { if (this.zustand[k] !== an) { this.zustand[k] = an; el.classList.toggle(k, an); } }

  // je Bild: Kamera nachführen, Knöpfe zeigen, was gerade geht
  bild(dt, S, kam, haken) {
    this.S = S; if (!this.e.touch) return;
    this.schauRuhe += dt;
    const v = Math.hypot(S.v.x, S.v.z), schaut = this.schauRuhe < 0.45 || [...this.finger.values()].some(f => f.art === 'schau');
    let ziel = 0;
    if (TOUCH.folgt && this.e.gefangen && !schaut && v > 2.5) {
      const d = winkel(Math.atan2(-S.v.x, -S.v.z) - kam.gier), a = Math.abs(d);
      // quer am stärksten; wer auf die Kamera zuläuft, wird nicht herumgedreht
      const u = Math.max(0, Math.min(1, (a - 2) / 0.7)), zurueck = 1 - u * u * (3 - 2 * u);
      ziel = Math.sign(d) * Math.sin(Math.min(a, Math.PI / 2)) * zurueck * Math.min(1, v / 11) * (S.wand || S.gleiten ? 2.4 : S.haken ? 0.9 : 1.5);
    }
    this.rate += (ziel - this.rate) * Math.min(1, dt * (schaut ? 14 : 4));
    kam.gier += this.rate * dt;
    const [sprung, hk, tempo] = this.knoepfe, luft = !S.amBoden, frei = luft && !S.haken && !S.wand && !S.gleiten;
    this.schalter('aus', sprung.el, frei && !S.luftSprung && !(S.wandNah > 0));
    this.schalter('ziel', hk.el, !!haken.ziel || !!S.haken);
    this.schalter('luft', tempo.el, luft);
    this.schalter('leer', tempo.el, frei ? S.luftDashFrei === false || S.luftDashPause > 0 : luft);
  }
}
