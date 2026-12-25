// Pause wie das Hauptmenü: die Menüpunkte links schalten die Tafel rechts um (Einstellungen, Steuerung).
// Merkt sich den Punkt für diesen Tab. Keine Klick-Töne.
const pause = document.getElementById('pause');
const knoepfe = [...pause.querySelectorAll('[data-reiter]')];
const seiten = [...pause.querySelectorAll('[data-reiter-inhalt]')];
import { ZEICHEN } from './touch.js?v=v0.17';
for (const dt of pause.querySelectorAll('[data-zeichen]')) dt.innerHTML = dt.dataset.zeichen.split(',').map(z => `<i class="zeichen-knopf">${ZEICHEN[z]}</i>`).join('');
document.getElementById('fehlerNeu').onclick = () => location.reload();
const MERK = 'vaultline.pauseReiter';

function zeigen(name) {
  if (!seiten.some(s => s.dataset.reiterInhalt === name)) name = 'einstellungen';
  for (const k of knoepfe) k.classList.toggle('an', k.dataset.reiter === name);
  for (const s of seiten) s.hidden = s.dataset.reiterInhalt !== name;
  pause.querySelector('.pause-tafel').scrollTop = 0;
  try { sessionStorage.setItem(MERK, name); } catch (e) { /* egal */ }
}

// Ein Klick ins freie Bild (auf #pause selbst) spielt weiter wie bisher (start.js), Tafel und Menü fangen das nicht ab.
for (const k of knoepfe) k.addEventListener('click', () => zeigen(k.dataset.reiter));
let start = 'einstellungen';
try { start = sessionStorage.getItem(MERK) || 'einstellungen'; } catch (e) { /* egal */ }
zeigen(start);
