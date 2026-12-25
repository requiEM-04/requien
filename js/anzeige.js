// Anzeige im Spiel (v0.10): Tempo als Reihe schräger Felder, zwei Rauten für Doppelsprung und Luft-Dash, Punkt in der Bildmitte,
// große Ortszeile beim Start und Hinweise mit Tasten, die genau dann kommen, wenn man sie braucht, und nach dem Benutzen nie wieder.
// Ersetzt die lange Tastenliste oben rechts. Alles liest nur aus der Steuerung und schreibt nur geänderte Werte ins Bild.
import { W } from './werte.js?v=v0.17';
import { ZEICHEN } from './touch.js?v=v0.17';
import { art } from './geraet.js?v=v0.17';
import { padText } from './pad.js?v=v0.17';

const FELDER = 18, MERK = 'vaultline.gelernt';
const taste = t => `<kbd>${t}</kbd>`, knopf = k => `<i class="zeichen-knopf">${ZEICHEN[k]}</i>`;
// touch = Text für die Finger, pad = für den Controller ({R2} wird zum Tastenbild), zeig = dieser Knopf pulst solange
// Hinweise in Reihenfolge: wann zeigen (z = Zustand), woran man merkt, dass es gelernt ist
const HINWEISE = [
  { id: 'laufen', zeig: 'stick', pad: '{links} laufen, {rechts} umschauen', touch: 'Links ziehen und laufen, rechts wischen und umschauen', text: taste('W') + taste('A') + taste('S') + taste('D') + ' laufen, Maus schaut', wann: () => true, da: z => z.vh > 4, dauer: 1.2 },
  { id: 'rennen', zeig: 'stick', pad: '{links} ganz nach außen: rennen', touch: 'Linken Daumen weit nach außen: rennen', text: taste('Umschalt') + ' halten und rennen', wann: () => true, da: z => z.vh > 11, dauer: 0.8 },
  { id: 'sprung', zeig: 'sprung', pad: '{L1} oder {A} springen, in der Luft noch einmal', touch: knopf('sprung') + ' springen, in der Luft noch einmal', text: taste('Leertaste') + ' springen, in der Luft noch einmal', wann: z => z.boden, da: z => z.ereignis === 'doppel', dauer: 0 },
  { id: 'slide', zeig: 'tempo', pad: '{L2} im Lauf: Slide, danach springen gibt Tempo', touch: knopf('slide') + ' im Lauf: Slide, danach springen gibt Tempo', text: taste('C') + ' im Lauf: Slide, danach springen gibt Tempo', wann: z => z.boden && z.vh > 7, da: z => z.slide, dauer: 0.1 },
  { id: 'dash', zeig: 'tempo', pad: '{L2} in der Luft: Dash', touch: knopf('dash') + ' in der Luft: Dash', text: taste('Umschalt') + ' in der Luft: Dash', wann: z => !z.boden && z.vh > 5, da: z => z.ereignis === 'luftdash', dauer: 0 },
  { id: 'haken', zeig: 'haken', pad: '{R2} halten: am orangen Ring schwingen', touch: knopf('haken') + ' halten: am orangen Ring schwingen', text: taste('E') + ' oder ' + taste('rechte Maus') + ' halten: am orangen Ring schwingen', wann: z => z.ziel, da: z => z.haken, dauer: 0.5, vor: true },
  { id: 'los', text: 'Loslassen, wenn es wieder aufwärts geht', wann: z => z.haken, da: z => z.perfekt, dauer: 0, vor: true },
  { id: 'wand', pad: 'Schräg an die Wand mit den orangen Winkeln springen und {links} darauf zu halten', touch: 'Schräg an die Wand mit den orangen Winkeln springen und darauf zu lenken', text: 'Schräg an die Wand mit den orangen Winkeln springen und ' + taste('W') + ' halten', wann: z => z.nahWand, da: z => z.wand, dauer: 0.3, vor: true },
  { id: 'wind', text: 'Lauf in den blauen Wind, er trägt dich hinauf', wann: z => z.nahWind, da: z => z.wind, dauer: 0.3, vor: true },
  { id: 'strom', text: 'Lauf in den Windstrom, er reißt dich mit', wann: z => z.nahStrom, da: z => z.strom, dauer: 0.3, vor: true },
  { id: 'lotse', text: 'Der goldene Vogel fliegt zum nächsten Splitter', wann: z => z.lotse && z.boden, da: z => z.lotse, dauer: 5, vor: true },
  { id: 'tuch', text: 'Spring auf das Segeltuch, es federt. Springen halten: noch höher', wann: z => z.nahTuch, da: z => z.ereignis === 'tuch', dauer: 0, vor: true },
  { id: 'schiene', text: 'Auf die orange Schiene springen', wann: z => z.nahSchiene, da: z => z.gleiten, dauer: 0.3, vor: true },
];

export class Anzeige {
  constructor({ steuerung, haken, laufwaende, schienen }) {
    Object.assign(this, { S: steuerung, haken, laufwaende, schienen });
    const $ = s => document.querySelector(s);
    this.el = { tempo: $('#tempo'), zahl: $('#tempo b'), best: $('#tempo small'), hinweis: $('#hinweis'), ort: $('#ort'), mitte: $('#fadenkreuz'), sprung: $('#kannSprung'), dash: $('#kannDash') };
    const reihe = $('#tempo .felder'); reihe.innerHTML = '<i></i>'.repeat(FELDER); this.felder = [...reihe.children];
    this.v = 0; this.best = 0; this.voll = -1; this.text = ''; this.stillT = 0; this.zustand = {};
    let g = []; try { g = JSON.parse(localStorage.getItem(MERK) || '[]'); } catch (e) { /* ohne Speicher */ }
    this.gelernt = new Set(Array.isArray(g) ? g : []); this.offen = null; this.kann = {}; this.zeigT = 0; this.pause = 1.5; this.nahT = 0; this.wahr = { nahWand: false, nahSchiene: false, nahWind: false, nahTuch: false, nahStrom: false, lotse: false };
  }
  // Ortszeile: großer Name mit Zeile darunter, blendet nach gut 3 s wieder aus
  ort(name, unter = '') { const o = this.el.ort; o.querySelector('b').textContent = name; o.querySelector('span').textContent = unter; o.classList.remove('da'); void o.offsetWidth; o.classList.add('da'); }
  schalter(k, el, an) { if (this.zustand[k] !== an) { this.zustand[k] = an; el.classList.toggle('an', an); } }

  bild(dt, { gefangen }) {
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
    this.hinweise(dt, vh, gefangen);
  }

  hinweise(dt, vh, gefangen) {
    const el = this.el.hinweis;
    if (this.gelernt.size >= HINWEISE.length && !this.offen) { if (!el.hidden) { el.hidden = true; delete document.body.dataset.zeig; } return; }
    const S = this.S, z = { vh, boden: S.amBoden, slide: !!S.slide, haken: !!S.haken, wand: !!S.wand, gleiten: !!S.gleiten, wind: !!S.wind, strom: !!S.strom, ereignis: S.ereignis, perfekt: S.perfekt && !S.haken, ziel: !!this.haken.ziel, kante: S.kanteNah, ...this.wahr };
    // Nähe zu Lauf-Wand und Schiene nur viermal je Sekunde prüfen
    if ((this.nahT -= dt) <= 0) {
      this.nahT = 0.25; const f = S.fuss, q = this._q ||= f.clone();
      this.wahr.nahSchiene = this.schienen.some(s => { const p = s.naechster(f, q); return p.dh < 7 && Math.abs(f.y - p.p.y) < 5; });
      this.wahr.nahWind = S.winde.some(w => Math.hypot(w.x - f.x, w.z - f.z) < 9 && f.y > w.y0 - 2 && f.y < w.y0 + 6);
      this.wahr.nahStrom = S.stroeme.some(s => { const p = s.p[0]; return Math.hypot(p.x - f.x, p.z - f.z) < 14 && Math.abs(p.y - f.y) < 4; });
      this.wahr.nahTuch = S.tuecher.some(t => t.b && Math.hypot(t.x - f.x, t.z - f.z) < 10 && Math.abs(t.y - f.y) < 5);
      this.wahr.nahWand = this.laufwaende.some(w => w.traegt?.(f, 7, 2));
    }
    // Was man schon kann, zählt auch, wenn gerade ein anderer Hinweis steht (nur der Lotse muss gezeigt worden sein)
    for (const h of HINWEISE) if (!this.gelernt.has(h.id) && h.da(z)) {
      if (h.id === 'lotse' && this.offen !== h) continue;
      const t = (this.kann[h.id] || 0) + dt; this.kann[h.id] = t; if (t < h.dauer) continue;
      this.gelernt.add(h.id); try { localStorage.setItem(MERK, JSON.stringify([...this.gelernt])); } catch (e) { /* ohne Speicher */ }
      if (this.offen === h) { this.offen = null; this.pause = 1.2; }
    }
    if (this.offen) { this.zeigT += dt; if (!this.offen.wann(z) && this.zeigT > 2.5) this.offen = null; }
    this.pause = Math.max(0, this.pause - (gefangen ? dt : 0));
    if (gefangen && this.pause <= 0) {
      const frei = HINWEISE.filter(h => !this.gelernt.has(h.id) && h.wann(z)), h = frei.find(x => x.id === 'sprung' && z.kante) || frei.find(x => x.vor && this.gelernt.has('laufen')) || frei[0];
      if (h && h !== this.offen && (!this.offen || ((h.vor || h.id === 'sprung' && z.kante) && !this.offen.vor))) { this.offen = h; this.zeigT = 0; this.artWar = null; }
    }
    // Text passend zur Eingabe, auch wenn sie mitten im Hinweis wechselt
    const a = art(); if (this.offen && this.artWar !== a) { this.artWar = a; const h = this.offen; el.innerHTML = a === 'pad' && h.pad ? padText(h.pad) : a === 'touch' && h.touch || h.text; }
    const da = !!this.offen && gefangen; if (this.zustand.hinweis !== da) { this.zustand.hinweis = da; el.classList.toggle('da', da); }
    const zeig = da && a === 'touch' && this.offen.zeig || ''; if (this.zeig !== zeig) { this.zeig = zeig; document.body.dataset.zeig = zeig; }
  }
}
