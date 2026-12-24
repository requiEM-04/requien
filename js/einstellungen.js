// Einstellungen (v0.10): eine Tafel für Hauptmenü und Pause, aus einer Stelle gebaut: Grafik, Töne, Musik, Blitze, Wackeln, Maus.
// Alles wirkt sofort und bleibt im Browser gespeichert. Keine Klick-Töne.
import { tonZeile, tonAnwenden, tonLesen, musikZeile } from './ton_einstellung.js?v=v0.13';
import { RUHE, ruheSetzen } from './ruhe.js?v=v0.13';
import { TOUCH, folgtSetzen } from './geraet.js?v=v0.13';
import { W, speichern } from './werte.js?v=v0.13';

const GRAFIK = 'vaultline.grafik';   // gleicher Schlüssel wie grafik.js (ohne drei.js zu laden)
const lies = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const wahl = (name, art, werte) => `<div class="zeile"><span>${name}</span><div class="wahl" data-wahl="${art}">${werte.map(([w, t]) => `<button type="button" data-wert="${w}">${t}</button>`).join('')}</div></div>`;
const laut = (name, art) => `<div class="zeile"><span>${name}</span><div class="wahl laut" data-${art}><button type="button" data-${art}-aus>Aus</button><input class="tonregler" type="range" min="0" max="100" step="1" data-${art}-regler aria-label="${name}: Lautstärke"><span class="laut-zahl" data-${art}-zahl></span></div></div>`;

// ziel: Element, das die Zeilen bekommt. stufe(): aktuelle Grafikstufe, beiStufe(wert): im Spiel sofort umschalten
export function einstellungenBauen(ziel, { stufe = () => lies(GRAFIK) || 'mittel', beiStufe = null } = {}) {
  ziel.innerHTML = wahl('Grafik', 'grafik', [['leicht', 'Leicht'], ['mittel', 'Mittel'], ['hoch', 'Hoch']]) + laut('Töne', 'ton') + laut('Musik', 'musik')
    + wahl('Blitze', 'blitze', [['voll', 'Voll'], ['gedaempft', 'Gedämpft']]) + wahl('Wackeln', 'wackeln', [['voll', 'Voll'], ['halb', 'Halb'], ['aus', 'Aus']])
    + '<div class="nur-touch">' + wahl('Kamera folgt', 'folgt', [['an', 'An'], ['aus', 'Aus']]) + '</div>'
    + '<div class="zeile"><span><span class="nur-maus">Maus</span><span class="nur-touch">Umsehen</span></span><div class="wahl laut"><input class="tonregler breit" type="range" min="20" max="300" step="5" data-maus aria-label="Empfindlichkeit beim Umsehen"><span class="laut-zahl" data-maus-zahl></span></div></div>';
  tonAnwenden(tonLesen());
  const an = (art, lesen, setzen) => {
    const k = [...ziel.querySelectorAll(`[data-wahl="${art}"] button`)], zeigen = () => { const w = lesen(); k.forEach(b => { b.classList.toggle('an', b.dataset.wert === w); b.setAttribute('aria-pressed', String(b.dataset.wert === w)); }); };
    k.forEach(b => { b.onclick = () => { setzen(b.dataset.wert); zeigen(); }; }); zeigen(); return zeigen;
  };
  const grafik = an('grafik', stufe, w => { try { localStorage.setItem(GRAFIK, w); } catch (e) { /* ohne Speicher */ } beiStufe?.(w); });
  for (const art of ['blitze', 'wackeln']) an(art, () => RUHE[art], w => ruheSetzen(art, w));
  an('folgt', () => TOUCH.folgt ? 'an' : 'aus', w => folgtSetzen(w === 'an'));
  const q = s => ziel.querySelector(s);
  tonZeile({ knopf: q('[data-ton-aus]'), regler: q('[data-ton-regler]'), zahl: q('[data-ton-zahl]') });
  musikZeile({ knopf: q('[data-musik-aus]'), regler: q('[data-musik-regler]'), zahl: q('[data-musik-zahl]') });
  const m = q('[data-maus]'), mz = q('[data-maus-zahl]'), mausZeigen = () => { m.value = String(Math.round(W.maus * 100)); mz.textContent = W.maus.toFixed(2).replace('.', ','); };
  m.oninput = () => { W.maus = m.value / 100; speichern(); mausZeigen(); }; mausZeigen();
  return { grafik, maus: mausZeigen };
}
