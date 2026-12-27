// Einstieg: erst das Hauptmenü über der gezeichneten Kulisse (kulisse.js), „Spielen“ lädt den Wald.
// Danach der Ladebildschirm über derselben Kulisse: Balken mit Prozent, Tipps zum Schwingen und Kämpfen. Ist das Spiel da
// (start.js blendet #laden aus), blendet die Kulisse weich aus und hält an.
// Mit ?ohnefang (automatische Prüfungen) geht es ohne Kulisse gleich ins Spiel, mit ?direkt ohne Menü.
import './browser_tasten.js?v=r0.3';
import { art } from './geraet.js?v=r0.3';
import { padText } from './pad.js?v=r0.3';
import './padmenue.js?v=r0.3';
import { einstellungenBauen } from './einstellungen.js?v=r0.3';
import { musikStart } from './musik.js?v=r0.3';
import { STATIONEN } from './namen.js?v=r0.3';
import { ETAPPEN, LETZTE, GEGNER, ersteEtappe } from './etappen.js?v=r0.3';
import { STUFEN, standLesen, bestLesen, alsZeit } from './stand.js?v=r0.3';
import { kulisseStarten } from './kulisse.js?v=r0.3';

const P = new URLSearchParams(location.search);
const $ = s => document.querySelector(s);
const RUHIG = P.has('ruhig') || matchMedia('(prefers-reduced-motion: reduce)').matches;
let kulisse = null;
const spiel = () => import('./start.js?v=r0.3');

// Was das Spiel gleich braucht, schon während des Menüs in den Zwischenspeicher holen (nur laden, nicht auswerten)
// Nur was die Welt braucht, in der es weitergeht
const VORAUS = () => {
  const welt = ETAPPEN[ersteEtappe()].welt, arten = new Set(ETAPPEN.filter(e => e.welt === welt).flatMap(e => e.gegner || []).map(id => GEGNER[id].art || id));
  return ['../vendor/gpu/drei-gpu.js?v=r187', '../vendor/gpu/rapier.js?v=0.21.0', '../modelle/figur/schnitter.glb', ...[...arten].map(a => `../modelle/riese/${a}.glb`)];
};
function vorausLaden() {
  for (const u of VORAUS()) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = new URL(u, import.meta.url).href; document.head.appendChild(l); }
}

// ---------- Ladebildschirm ----------
const TIPPS_ALLE = [
  'Je schneller du bist, desto tiefer geht der Schnitt. Hol Schwung, bevor du zuschlägst.',
  'Hellgrüne Stellen sind schwach: der Nacken und bei manchen auch Knie oder Masken.',
  'Nach einem Schnitt schützt Omen seinen Nacken. Brich ihm ein Knie, dann liegt er wieder offen.',
  'Jeder Angriff kündigt sich an: Er holt aus, das Holz knarrt, ein Pfeil zeigt die Richtung.',
  'Requien drehen sich langsam. Flieg um sie herum, statt auf sie zu.',
  'Lass die Seile los, wenn es steil nach oben geht. So nimmst du den meisten Schwung mit.',
  'Seile halten auch am Requiem selbst. An seiner Schulter kommst du schnell in seinen Rücken.',
  'Dein Gas füllt sich von selbst wieder auf, am Boden am schnellsten.',
  'Der Büßer liegt nur offen, wenn sein Sprung ins Leere geht. Bleib in Bewegung.',
  'Die Masken an den Bäumen zeigen, wer dort begraben liegt.',
];
const TIPPS = [
  'Linke Maus wirft das linke Seil, rechte Maus das rechte. Beide zusammen ziehen dich am stärksten.',
  'Halte in der Luft die Leertaste für Gas. Kurz tippen gibt einen Stoß nach vorn.',
  'Hat er dich gepackt, drück schnell E, um dich loszuschneiden.', ...TIPPS_ALLE,
];
const TIPPS_TOUCH = [
  'Leg den rechten Daumen zwischen die beiden Seil-Knöpfe: So wirfst du beide zugleich.',
  'Wisch vom Seil hinauf auf die Klingen: Das löst die Seile und schlägt sofort zu.',
  'Am Seil den linken Daumen ganz nach außen: Gas.',
  'Der Daumen auf dem Seil-Knopf lenkt beim Ziehen weiter die Kamera.',
  'Hat er dich gepackt, tipp schnell auf die Klingen, um dich loszuschneiden.', ...TIPPS_ALLE,
];
const TIPPS_PAD = [
  '{L2} wirft das linke Seil, {R2} das rechte. Beide zusammen ziehen dich am stärksten.',
  'Halte in der Luft {L1} für Gas. Kurz tippen gibt einen Stoß nach vorn.',
  'Drück den rechten Stick hinein: Die Kamera springt hinter dich.',
  'Hat er dich gepackt, drück schnell {R1}, um dich loszuschneiden.', ...TIPPS_ALLE,
];
function ladenZeigen() {
  $('#ladeOrt').textContent = STATIONEN[ersteEtappe()][0];
  const laden = $('#laden'), tipp = $('#ladeTipp'), balken = $('#ladeBalken'), prozent = $('#ladeProzent'), text = $('#ladeText');
  laden.hidden = false;
  if (text.textContent === 'Starte …') text.textContent = 'Lade Spiel …';
  // Prozent folgt dem Balken (start.js setzt nur Breite und Text)
  const zahl = () => { const w = parseFloat(balken.style.width) || 0; prozent.textContent = Math.round(w) + ' %'; };
  new MutationObserver(zahl).observe(balken, { attributes: true, attributeFilter: ['style'] });
  zahl();
  // Bis start.js den ersten Schritt meldet, kriecht der Balken ein wenig (Module laden)
  let kriech = 0;
  const kriechen = setInterval(() => { if (parseFloat(balken.style.width || 0) >= 5 || laden.hidden) return clearInterval(kriechen); kriech = Math.min(4, kriech + 0.5); balken.style.width = kriech + '%'; }, 300);
  // Tipps: wechseln alle 4,6 s, tippen sich ein (ruhig: stehen sofort da)
  let nr = Math.floor(Math.random() * TIPPS.length), tipper = 0;
  const naechster = () => {
    if (laden.hidden) { clearInterval(wechsel); clearInterval(tipper); return; }
    const a = art(), tipps = a === 'pad' ? TIPPS_PAD : a === 'touch' ? TIPPS_TOUCH : TIPPS, satz = tipps[nr++ % tipps.length];
    clearInterval(tipper);
    if (satz.includes('{')) { tipp.innerHTML = padText(satz); return; }   // mit Tastenbildern: steht sofort da
    if (RUHIG) { tipp.textContent = satz; return; }
    let k = 0; tipp.textContent = '';
    tipper = setInterval(() => { k += 2; tipp.textContent = satz.slice(0, k); if (k >= satz.length) clearInterval(tipper); }, 26);
  };
  naechster();
  const wechsel = setInterval(naechster, 4600);
  // Hängt es (60 s ohne Fertig), Hinweis mit „Neu laden“
  setTimeout(() => { if (!laden.hidden) $('#ladeHinweis').hidden = false; }, 60000);
  $('#ladeNeu').onclick = () => location.reload();
}
// Spiel da (start.js blendet #laden aus, oder die Fehlertafel kommt): Kulisse weich ausblenden und anhalten
function kulisseWeg() {
  const k = $('#kulisse');
  if (k.classList.contains('weg')) return;
  k.classList.add('weg');
  setTimeout(() => kulisse?.stop(), 800);
}
const spielFertig = () => $('#ladeText').textContent === 'Fertig' || !$('#fehler').hidden;
function kulisseBeimSpielWeg() {
  const laden = $('#laden');
  new MutationObserver(() => {
    const hm = $('#hauptmenue');
    if (laden.hidden && (!hm || hm.hidden)) kulisseWeg();
  }).observe(laden, { attributes: true, attributeFilter: ['hidden'] });
}

function menue() {
  const laden = $('#laden'), hm = $('#hauptmenue');
  laden.hidden = true;
  hm.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('menue-da')));
  const tafeln = [...hm.querySelectorAll('[data-tafel]')], nav = hm.querySelector('nav');
  const tafelAuf = name => { for (const t of tafeln) t.hidden = t.dataset.tafel !== name; nav.hidden = !!name; document.body.classList.toggle('einstellungen-offen', !!name); };

  // Mit Spielstand heißt der erste Punkt „Weiterspielen“ und nennt, wer als Nächstes wartet; ist alles geschafft, geht es noch einmal gegen den Letzten
  const stand = standLesen(), haupt = hm.querySelector('.haupt'), best = bestLesen(ETAPPEN[LETZTE].id);
  if (stand) {
    haupt.querySelector('em').textContent = stand === STUFEN ? 'Noch einmal' : 'Weiterspielen';
    haupt.querySelector('small').textContent = STATIONEN[stand][0] + (stand === STUFEN && best ? ' · ' + alsZeit(best) : '');
    // Kapitel: alles, was man schon erreicht hat, das erste heißt von vorn beginnen
    hm.querySelector('[data-tafel-auf=kapitel]').hidden = false; const liste = hm.querySelector('[data-kapitel]');
    for (let i = 0; i <= Math.min(stand, LETZTE); i++) { const k = document.createElement('button'); k.type = 'button'; k.dataset.spiel = i ? 'k' + i : 'neu'; k.innerHTML = '<i></i><span></span>'; k.firstChild.textContent = i + 1; k.lastChild.textContent = i ? STATIONEN[i][0] : 'Von vorn'; liste.append(k); }
  }
  // Aufbruch: Menü weicht, Kulisse rückt näher, dann der Ladebildschirm über derselben Szene; das Spiel lädt schon los
  let los = false;
  for (const k of hm.querySelectorAll('[data-spiel]')) k.addEventListener('click', () => {
    if (los) return; los = true;
    window.__start = k.dataset.spiel;
    document.body.classList.add('aufbruch');
    kulisse?.aufbruch();
    spiel();
    setTimeout(() => {
      hm.remove(); document.body.classList.remove('menue-da', 'einstellungen-offen', 'aufbruch');
      if (spielFertig()) kulisseWeg(); else ladenZeigen();
    }, RUHIG ? 0 : 380);
  });
  for (const k of hm.querySelectorAll('[data-tafel-auf]')) k.addEventListener('click', () => tafelAuf(k.dataset.tafelAuf));
  for (const t of tafeln) t.querySelector('.zurueck').addEventListener('click', () => tafelAuf(''));
  // Esc und Maus-Zurück (browser_tasten.js schickt Esc) schließen die Tafel
  addEventListener('keydown', e => { if (e.code === 'Escape' && nav.hidden && hm.isConnected) tafelAuf(''); });

  einstellungenBauen(hm.querySelector('[data-einstellungs-zeilen]'));

  // Leerlauf nutzen: Spiel-Dateien vorladen
  (window.requestIdleCallback || (f => setTimeout(f, 800)))(vorausLaden);
}

// ---------- Los ----------
if (!P.has('ohnefang')) {
  try { kulisse = kulisseStarten($('#kulisse'), { ruhig: RUHIG, welt: ETAPPEN[ersteEtappe()].welt }); } catch (e) { console.warn('Kulisse:', e); }
  kulisseBeimSpielWeg();
  musikStart(false, ETAPPEN[ersteEtappe()].welt);
} else $('#kulisse').classList.add('weg');
if (P.has('ohnefang')) spiel();
else if (P.has('direkt')) { ladenZeigen(); spiel(); }
else menue();

