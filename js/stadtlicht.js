// Stadtlicht („Weck die Stadt“): Mit jedem Splitter gehen in der ganzen Stadt mehr Fenster an. Vom Fundort läuft eine Welle über die
// Häuser: vor ihr gilt noch der alte Stand, hinter ihr der neue, und die Fenster an ihrer Front leuchten kurz auf.
// Gerechnet wird im Fenster-Stoff (stoffe.js, wachHier), hier stehen nur die drei Werte dafür.
import { WELT } from './stoffe.js?v=v0.17';

const TEMPO = 46, WEIT = 420, ABSTAND = 26;   // m/s, Ende der Welle, frühestens dann beginnt eine neue (höchstens zwei je Sekunde)

export const STADTLICHT = {
  // anteil 0 … 1 der gefundenen Splitter; ohne p gilt er sofort überall
  setzen(anteil, p = null) {
    const w = WELT.welle.value;
    if (!p) { WELT.wach.value = WELT.wachAlt.value = anteil; w.w = 9999; return; }
    if (w.w > ABSTAND) { WELT.wachAlt.value = WELT.wach.value; w.set(p.x, p.y, p.z, 0); }
    WELT.wach.value = anteil;
  },
  bild(dt) { const w = WELT.welle.value; if (w.w < WEIT) { w.w += dt * TEMPO; if (w.w >= WEIT) { w.w = 9999; WELT.wachAlt.value = WELT.wach.value; } } },
};
