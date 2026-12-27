// Menüs mit dem Controller: Stick oder Steuerkreuz wählt, A nimmt, B geht zurück, links/rechts stellt eine Zeile der Einstellungen,
// L1/R1 blättert in der Pause, der rechte Stick rollt lange Tafeln. Die Auswahl ist die Klasse .pf (nicht der Fokus des Browsers,
// sonst drücken manche Browser den Knopf selbst noch einmal). Unten steht eine Leiste, was die Tasten tun.
import { K, padMenueSetzen, padTexte, beiPadWeg } from './pad.js?v=r0.3';
import { PAD, beiWechsel } from './geraet.js?v=r0.3';
import { klangGesperrt } from './klang.js?v=r0.3';

const $ = s => document.querySelector(s);
const sichtbar = e => !!e && e.getClientRects().length > 0;
const leiste = document.createElement('div'); leiste.id = 'padleiste'; leiste.className = 'nur-pad';
leiste.innerHTML = '<span data-pad-text="{A} Auswählen"></span><span class="pl-stellen" data-pad-text="{LINKS} Ändern"></span><span class="pl-blatt" data-pad-text="{L1}{R1} Blättern"></span><span class="pl-zurueck" data-pad-text="{B} Zurück"></span><span class="pl-ton">Einmal auf den Bildschirm tippen, dann kommt der Ton</span>';
document.body.appendChild(leiste); padTexte();

// Ebene, die gerade oben liegt: feld = Kasten mit den Punkten, zurueck = was B tut
function ebene() {
  if (sichtbar($('#fehler'))) return { feld: $('#fehler') };
  if (sichtbar($('#drehen'))) return null;
  if (sichtbar($('#regler'))) return { feld: null, zurueck: () => $('#los').click() };
  const hm = $('#hauptmenue');
  if (sichtbar(hm)) {
    if (document.body.classList.contains('aufbruch')) return null;
    const t = [...hm.querySelectorAll('.einstellungen')].find(sichtbar);
    return t ? { feld: t, rollt: t, zurueck: () => t.querySelector('.zurueck').click() } : { feld: hm.querySelector('nav') };
  }
  if (document.body.classList.contains('kampf-ende')) return { feld: $('#kampf .ende') };
  if (sichtbar($('#laden'))) return { feld: $('#ladeHinweis') };
  if (sichtbar($('#pause'))) {
    const t = $('.pause-tafel'), nav = $('#pause nav');
    return inTafel ? { feld: t, rollt: t, pause: true, zurueck: () => { inTafel = false; waehlen(nav.querySelector('.punkt.an') || $('#los')); } }
      : { feld: nav, rollt: t, pause: true, zurueck: () => $('#los').click() };
  }
  return null;
}
const punkte = feld => feld ? [...feld.querySelectorAll('.punkt, .zeile, .kapitel button, .zurueck, .ende button, #fehlerNeu, #ladeNeu')].filter(sichtbar) : [];

let wahl = null, inTafel = false, halt = '', warte = 0, schnell = 0;
function waehlen(e) {
  if (wahl === e) return;
  wahl?.classList.remove('pf'); wahl = e; if (!e) return;
  e.classList.add('pf'); e.scrollIntoView({ block: 'nearest' });
}

// Zeile stellen: Auswahl springt zum Nachbarn, Schieber gehen in Schritten; A schaltet um
function stellen(z, r) {
  const s = z.querySelector('input[type=range]');
  if (s) { const g = Math.max(+s.step, (s.max - s.min) / 20 * (schnell > 6 ? 2 : 1)); s.value = +s.value + r * g; s.dispatchEvent(new Event('input', { bubbles: true })); return; }
  const k = [...z.querySelectorAll('.wahl button')], i = k.findIndex(b => b.classList.contains('an')); k[i + r]?.click();
}
function nehmen(e, E) {
  if (e.classList.contains('zeile')) {
    if (e.querySelector('input[type=range]')) { e.querySelector('.wahl button')?.click(); return; }   // Töne, Musik: Aus und An
    const k = [...e.querySelectorAll('.wahl button')], i = k.findIndex(b => b.classList.contains('an')); k[(i + 1) % k.length]?.click(); return;
  }
  e.click();
  if (E.pause && e.dataset.reiter) hinein();
}
function hinein() { inTafel = true; waehlen(punkte($('.pause-tafel'))[0] || null); }
function blaettern(r) {
  const k = [...document.querySelectorAll('#pause [data-reiter]')].filter(sichtbar), i = k.findIndex(b => b.classList.contains('an'));
  const n = k[(i + r + k.length) % k.length]; n.click();
  if (inTafel) { wahl?.classList.remove('pf'); wahl = null; hinein(); } else waehlen(n);
}

padMenueSetzen((Z, dt) => {
  const E = ebene(), P = punkte(E?.feld);
  if (!E) { waehlen(null); return; }
  if (!E.pause) inTafel = false;
  if (!P.includes(wahl)) waehlen(E.pause && !inTafel ? $('#los') : P[0] || null);
  // Richtung aus Kreuz oder Stick, gehalten wiederholt sie sich
  const x = Z.roh.x, y = Z.roh.y, weit = Math.hypot(x, y) > 0.55, quer = Math.abs(x) > Math.abs(y);
  const ri = Z.unten[K.HOCH] || (weit && !quer && y < 0) ? 'hoch' : Z.unten[K.RUNTER] || (weit && !quer && y > 0) ? 'runter' : Z.unten[K.LINKS] || (weit && quer && x < 0) ? 'links' : Z.unten[K.RECHTS] || (weit && quer && x > 0) ? 'rechts' : '';
  let los = false;
  if (ri !== halt) { halt = ri; los = !!ri; warte = 0.38; schnell = 0; } else if (ri && (warte -= dt) <= 0) { los = true; warte = 0.09; schnell++; }
  if (los) {
    const zeile = wahl?.classList.contains('zeile');
    if (ri === 'hoch' || ri === 'runter') {
      const r = ri === 'runter' ? 1 : -1, i = P.indexOf(wahl);
      if (P.length > 1) { if (schnell === 0 || P[i + r]) waehlen(P[(i + r + P.length) % P.length]); }   // gehalten hält am Ende an
      else if (inTafel) E.rollt.scrollTop += r * 40;
    } else if (zeile) stellen(wahl, ri === 'rechts' ? 1 : -1);
    else if (E.pause && !inTafel && ri === 'rechts') hinein();
    else if (inTafel && ri === 'links') E.zurueck();
  }
  if (E.rollt && Math.abs(Z.r.y) > 0) E.rollt.scrollTop += Z.r.y * 900 * dt;
  zeigen(E);
  for (const i of Z.neu) {
    if (i === K.A) { if (wahl) nehmen(wahl, E); }
    else if (i === K.B) E.zurueck?.();
    else if (i === K.MENUE) { if (E.pause) $('#los').click(); else if (wahl?.classList.contains('haupt')) wahl.click(); }
    else if (i === K.ANSICHT) { if (E.pause) $('#los').click(); }
    else if (E.pause && (i === K.L1 || i === K.R1)) blaettern(i === K.R1 ? 1 : -1);
    else continue;
    break;   // ein Knopf je Bild: danach kann schon eine andere Ebene oben liegen
  }
});
function zeigen(E) {
  leiste.classList.toggle('stellen', !!wahl?.classList.contains('zeile')); leiste.classList.toggle('blatt', !!E.pause); leiste.classList.toggle('zurueck', !!E.zurueck);
  leiste.classList.toggle('ohneton', klangGesperrt());
}
// Pause öffnet sich (start.js): Auswahl auf „Weiter“, mit der Ansicht-Taste gleich in der Steuerung
export function padPause(reiter) {
  inTafel = false; waehlen(null); if (!PAD.an) return;
  const k = reiter && $(`#pause [data-reiter=${reiter}]`);
  if (sichtbar(k)) { k.click(); hinein(); } else waehlen($('#los'));
}
beiWechsel(a => { if (a !== 'pad') { waehlen(null); inTafel = false; } });
// Controller aus oder leer: Meldung in der Pause (start.js hält an)
beiPadWeg(() => { const m = $('#padWeg'); if (m) m.hidden = false; });
beiWechsel(a => { const m = $('#padWeg'); if (m && a === 'pad') m.hidden = true; });
