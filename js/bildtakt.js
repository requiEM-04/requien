// Bildtakt: passt die Auflösung an, ohne dabei selbst zu ruckeln. Jede Änderung legt alle Bildziele neu an und kostet am Handy ein
// sichtbares Stocken, deshalb gilt:
// - Es zählt der Median von zwei Sekunden, nicht der Schnitt: ein einzelner Haker ändert nichts.
// - Kleiner wird das Bild erst nach zwei langsamen Abschnitten hintereinander, dann gleich spürbar.
// - Größer wird es nur, wenn die Figur steht oder Pause ist, und eine Größe, die zu langsam war, wird erst nach einer Minute
//   wieder versucht. So pendelt es nicht.
// - In der Pause zeichnet das Handy kaum (start.js). Dort zeigt der Abstand der Bilder, wie oft der Bildschirm überhaupt zeigt: im
//   Stromsparmodus fest 30 mal je Sekunde. Dann sind 30 Bilder kein Grund für weniger Auflösung.
// Kennt keine Grafik, nur Zahlen: bild() gibt { skala } oder { leicht: true } zurück oder null.
const FENSTER = 2, RUHE = 3, KLEINSTE = 0.55;   // s je Abschnitt, s nach dem Weiterspielen ohne Messung, Anteil der Auflösung

export class Bildtakt {
  constructor({ handy = false } = {}) {
    this.handy = handy; this.z = new Float32Array(512); this.n = 0; this.t = 0; this.warte = 0.3; this.schirm = 60; this.fps = 0;
    this.langsam = 0; this.zuGross = 2; this.zuGrossT = 0; this.abschnitte = 0; this.imSpiel = false;
  }
  leeren() { this.n = 0; this.t = 0; }
  median() { const s = this.z.slice(0, this.n).sort(); return s[this.n >> 1]; }
  get grenze() { return this.schirm < 35 ? 25 : 40; }

  // je Bild: dt = echte Zeit seit dem letzten Bild, spielt = nicht in der Pause, steht = Figur ruht, skala = jetzige Auflösung,
  // stufeFrei = die Grafikstufe darf noch von selbst auf „leicht“ gehen
  bild(dt, { spielt, steht = false, skala = 1, stufeFrei = false }) {
    if (spielt !== this.imSpiel) { this.imSpiel = spielt; this.leeren(); this.langsam = 0; this.warte = spielt ? RUHE : 0.3; if (!spielt) return this.groesser(skala); }
    if (dt > 0.25) return null;            // App gewechselt oder geladen
    this.zuGrossT -= dt;
    if (this.warte > 0) { this.warte -= dt; return null; }
    if (this.n < this.z.length) this.z[this.n++] = dt;
    this.t += dt;
    if (!spielt) { if (this.handy && this.n >= 24) { const f = 1 / this.median(); this.schirm = f < 35 ? 30 : 60; this.leeren(); } return null; }
    if (this.t < FENSTER) return steht ? this.groesser(skala) : null;
    const f = this.fps = 1 / this.median(); this.leeren(); this.abschnitte++;
    if (f >= this.grenze) { this.langsam = 0; return null; }
    if (++this.langsam < 2) return null;
    this.langsam = 0; this.warte = 0.5;
    if (stufeFrei && this.abschnitte <= 4 && f < (this.handy ? 26 : 42)) return { leicht: true };
    if (skala <= KLEINSTE) return null;
    this.zuGross = skala; this.zuGrossT = 60; this.fps = 0;
    return { skala: Math.max(KLEINSTE, skala - (f < this.grenze * 0.7 ? 0.25 : 0.15)) };
  }
  groesser(skala) {
    if (skala >= 1 || this.fps < Math.min(57, this.schirm * 0.95)) return null;
    const neu = Math.min(1, skala + 0.15); if (neu >= this.zuGross - 0.01 && this.zuGrossT > 0) return null;
    this.fps = 0; this.warte = 0.5; this.leeren(); return { skala: neu };
  }
}
