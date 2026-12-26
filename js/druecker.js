// Knöpfe, die Tasten drücken: gemeinsam für Finger (touch.js) und Controller (pad.js). Das Spiel kennt nur Tasten (eingabe.js).
// Aktionen: sprung, haken (halten), tempo = Slide am Boden und Dash in der Luft; gehalten gleich der nächste Slide beim Landen.
const TASTE = { sprung: 'Space', haken: 'KeyE', tempo: 'KeyC', seilL: 'SeilL', seilR: 'SeilR', seil: 'Seil', hieb: 'Hieb' };
const TIPP_TAKTE = 7;   // Schritte: so lange zählt ein kurzer Sprung-Tipp mindestens als gehalten

export class Druecker {
  constructor(eingabe) { this.e = eingabe; this.gehalten = new Map(); }
  // S = Steuerung: entscheidet, ob „tempo“ ein Slide oder ein Dash ist
  druck(art, S) {
    if (!TASTE[art]) return;
    this.taste(TASTE[art]);
    if (art === 'tempo' && S && !S.amBoden && !S.haken && !S.wand && !S.gleiten) this.e.gedrueckt.add('ShiftLeft');   // in der Luft: Dash
  }
  lassen(art) { const c = TASTE[art], h = c && this.gehalten.get(c); if (!h) return; if (c === 'Space' && h.n < TIPP_TAKTE) h.los = true; else this.tasteLos(c); }
  taste(c) { this.e.unten.add(c); this.e.gedrueckt.add(c); this.gehalten.set(c, { n: 0, los: false }); }
  tasteLos(c) { if (!this.gehalten.delete(c)) return; if (this.e.unten.delete(c)) this.e.losgelassen.add(c); }
  // je Schritt: kurze Tipps auslaufen lassen
  schritt() { for (const [c, h] of this.gehalten) if (++h.n >= TIPP_TAKTE && h.los) this.tasteLos(c); }
  alleLos() { for (const c of [...this.gehalten.keys()]) this.tasteLos(c); }
}
