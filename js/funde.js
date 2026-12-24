// Funde: merkt sich, in welchem Bezirk man ist (Zähler und Ortszeile), verteilt die Belohnungen und füllt die Liste in der Pause.
// - Hälfte der Splitter eines Viertels: sein Wahrzeichen erwacht (Leuchtfeuer im Windhafen, Windrad in der Sturmklamm).
// - Alle Splitter eines Bezirks: Meldung. Sternbild „Der Anker“: goldener Schal. „Die Schwalbe“: goldene Luftfahnen.
export class Funde {
  constructor({ sammeln, geheim, bezirke, anzeige, goldenerSchal, goldeneFahnen }) {
    Object.assign(this, { sammeln, geheim, bezirke, anzeige, goldenerSchal, goldeneFahnen });
    this.bezirk = bezirke[0]; this.warten = []; this.zeigT = 0; this.wechselT = 0;
    sammeln.zeigeBereich([this.bezirk.ab, this.bezirk.bis]);
    for (const b of bezirke) if (this.halb(b)) b.zeichen?.an(true);
    if (geheim?.fertig('anker')) goldenerSchal(); if (geheim?.fertig('schwalbe')) goldeneFahnen();
    this.tafel = document.querySelector('#funde'); const k = document.querySelector('[data-reiter="funde"]'); if (k) k.hidden = false;
  }
  anteil(b) { return [this.sammeln.zahl([b.ab, b.bis]), b.bis - b.ab]; }
  halb(b) { const [n, alle] = this.anteil(b); return n >= Math.ceil(alle / 2); }
  // Meldungen nacheinander zeigen, damit keine die andere abschneidet
  melden(name, unter) { this.warten.push([name, unter]); }
  splitter() {
    for (const b of this.bezirke) if (b.zeichen && !b.zeichen.brennt && this.halb(b)) { b.zeichen.an(); this.melden(...b.erwacht); }
    const [n, alle] = this.anteil(this.bezirk); if (n === alle) this.melden(this.bezirk.name, 'Alle ' + alle + ' Splitter gefunden');
  }
  stern(s) {
    const [n, alle] = this.geheim.anteil(s.bild);
    this.melden(s.name, 'Sternlicht ' + n + ' von ' + alle);
    if (n < alle) return;
    if (s.bild === 'anker') { this.goldenerSchal(); this.melden('Der Anker leuchtet', 'Dein Schal ist jetzt golden'); }
    else { this.goldeneFahnen(); this.melden('Die Schwalbe fliegt', 'Deine Luftfahnen sind jetzt golden'); }
  }
  schritt(dt, fuss) {
    // Bezirk erst wechseln, wenn man eine halbe Sekunde drüben ist (kein Hin und Her an der Grenze)
    const b = this.bezirke.find(q => q.in(fuss));
    if (b && b !== this.bezirk) { if ((this.wechselT += dt) > 0.5) { this.wechselT = 0; this.bezirk = b; this.sammeln.zeigeBereich([b.ab, b.bis]); this.melden(b.name, b.unter); } } else this.wechselT = 0;
    this.zeigT = Math.max(0, this.zeigT - dt);
    if (this.warten.length && this.zeigT <= 0) { this.anzeige.ort(...this.warten.shift()); this.zeigT = 3.4; }
  }
  // Liste in der Pause
  zeigen() {
    if (!this.tafel) return;
    const zeile = b => { const [n, alle] = this.anteil(b); return `<div class="fund-zeile"><b>${b.name}</b><span>${n} / ${alle}</span><i style="--anteil:${(n / alle * 100).toFixed(1)}%"></i></div>`; };
    this.tafel.innerHTML = this.bezirke.map(zeile).join('') + (this.geheim ? `<h3>Sternlichter ${this.geheim.anzahl} / ${this.geheim.sterne.length}</h3><ul>${this.geheim.liste().map(l => `<li class="${l.da ? 'da' : ''}">${l.text}</li>`).join('')}</ul>` : '');
  }
}
