// Funde: merkt sich, in welchem Bezirk man ist (Zähler und Ortszeile), verteilt die Belohnungen und füllt die Liste in der Pause.
// - Hälfte der Splitter im Windhafen: das Leuchtfeuer brennt und dreht sich, zu sehen aus der ganzen Stadt.
// - Alle Splitter eines Bezirks: Meldung. Alle acht Sternlichter: goldener Schal und fertiges Sternbild.
export class Funde {
  constructor({ sammeln, geheim, bezirke, feuer, anzeige, ton, goldenerSchal }) {
    Object.assign(this, { sammeln, geheim, bezirke, feuer, anzeige, ton, goldenerSchal });
    this.bezirk = bezirke[0]; this.warten = []; this.zeigT = 0; this.wechselT = 0;
    sammeln.zeigeBereich([this.bezirk.ab, this.bezirk.bis]);
    if (this.hafenHalb()) feuer?.an(true);
    if (geheim?.alle) goldenerSchal();
    this.tafel = document.querySelector('#funde'); const k = document.querySelector('[data-reiter="funde"]'); if (k) k.hidden = false;
  }
  anteil(b) { return [this.sammeln.zahl([b.ab, b.bis]), b.bis - b.ab]; }
  hafenHalb() { const b = this.bezirke[1]; if (!b) return false; const [n, alle] = this.anteil(b); return n >= Math.ceil(alle / 2); }
  // Meldungen nacheinander zeigen, damit keine die andere abschneidet
  melden(name, unter) { this.warten.push([name, unter]); }
  splitter() {
    if (this.feuer && !this.feuer.brennt && this.hafenHalb()) { this.feuer.an(); this.melden('Das Leuchtfeuer brennt', 'Der Windhafen ist wach'); }
    const [n, alle] = this.anteil(this.bezirk); if (n === alle) this.melden(this.bezirk.name, 'Alle ' + alle + ' Splitter gefunden');
  }
  stern(s) {
    this.melden(s.name, 'Sternlicht ' + this.geheim.anzahl + ' von ' + this.geheim.sterne.length);
    if (this.geheim.alle) { this.goldenerSchal(); this.melden('Der Anker leuchtet', 'Dein Schal ist jetzt golden'); }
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
