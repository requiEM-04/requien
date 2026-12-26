// Tafel „Steuerung“ in Hauptmenü und Pause: eine Liste je Eingabe (Maus und Tastatur, Finger, Controller).
import './kampftouch.js?v=r0.3';   // ergänzt ZEICHEN um Seile, Klingen und Gas
import { ZEICHEN } from './touch.js?v=r0.3';
import { padTexte } from './pad.js?v=r0.3';

const k = (...t) => t.map(x => `<kbd>${x}</kbd>`).join(' '), z = (...n) => n.map(x => `<i class="zeichen-knopf">${ZEICHEN[x]}</i>`).join('');
const MAUS = [
  [k('linke Maus'), 'Linkes Seil. Halten zieht dich, loslassen nimmt den Schwung mit'],
  [k('rechte Maus'), 'Rechtes Seil. Beide zusammen ziehen am stärksten'],
  [k('E'), 'Klingen. Treffen, sobald eine schwache Stelle nah ist'],
  [k('Leertaste'), 'Springen. In der Luft halten: Gas, tippen: Stoß nach vorn'],
  [k('W') + k('A') + k('S') + k('D'), 'Laufen, im Flug lenken'],
  [k('R'), 'Zum Requiem oder zum nächsten Ziel schauen'],
  [k('Umschalt'), 'Rennen, in der Luft: Dash'],
  [k('C'), 'Slide aus dem Lauf'],
  [k('T'), 'Zurück zum Haltepunkt'],
];
const FINGER = [
  ['Linker Daumen', 'Laufen. Im Flug lenkst du damit, zur Seite halten fliegt eine Kurve'],
  [z('seil'), 'Seile: halten zieht dich und greift von selbst nach, loslassen nimmt den Schwung mit'],
  [z('hieb'), 'Klingen. Du darfst früh drücken: sie treffen, sobald die Stelle nah ist. Vom Seil hinaufwischen geht auch'],
  [z('gas'), 'Springen. In der Luft halten: Gas, tippen: Stoß nach vorn'],
  [z('blick'), 'Zum Requiem oder zum nächsten Ziel schauen'],
  ['Rechts wischen', 'Umschauen, auch während du das Seil hältst'],
];
const PAD = [
  ['{L2}{R2}', 'Linkes und rechtes Seil: halten zieht dich, loslassen nimmt den Schwung mit'],
  ['{R1}{X}', 'Klingen. Treffen, sobald eine schwache Stelle nah ist'],
  ['{L1}{A}', 'Springen. In der Luft halten: Gas, tippen: Stoß nach vorn'],
  ['{B}', 'Am Boden Slide, in der Luft Dash'],
  ['{links}', 'Laufen, im Flug lenken'],
  ['{rechts}', 'Umschauen. Hineindrücken: zum Requiem oder zum Ziel schauen'],
  ['{MENUE}', 'Pause'],
];
const liste = (klasse, zeilen, pad) => `<dl class="liste ${klasse}">${zeilen.map(([a, b]) => `<dt${pad ? ` data-pad-text="${a}"` : ''}>${pad ? '' : a}</dt><dd>${b}</dd>`).join('')}</dl>`;
export function steuerungBauen(ziel) {
  ziel.innerHTML = liste('nur-maus', MAUS) + liste('nur-touch', FINGER) + liste('nur-pad', PAD, true)
    + '<p class="klein farben"><i class="o"></i>Orange trägt dich: Seile und Gas <i class="s"></i>Hellgrün ist schwach: Nacken, Knie, Masken</p>';
  padTexte(ziel);
}
