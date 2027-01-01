// Anzeige im Riesenkampf: Herzen und Gas (mit der Maus unten in der Mitte, sonst oben links), oben Name mit Kerben und Knien, Marke auf der Schwachstelle, Pfeil
// für Angriffe von außerhalb des Bildes, Zeilen und Szenen-Balken. Hinweise führen in der Reihenfolge, in der man sie braucht.
import * as T from 'drei';
import { art } from './geraet.js?v=r0.7';
import { ZEICHEN } from './touch.js?v=r0.7';
import { padText } from './pad.js?v=r0.7';
import { NAMEN } from './namen.js?v=r0.7';
import { ETAPPEN } from './etappen.js?v=r0.7';
import { verlassenErlauben } from './browser_tasten.js?v=r0.7';
import { standLesen, bestLesen, bestMerken, alsZeit as zeit } from './stand.js?v=r0.7';
import { RUHE } from './ruhe.js?v=r0.7';
import { Blutbild } from './blutbild.js?v=r0.7';

const k = t => `<kbd>${t}</kbd>`, z = n => `<i class="zeichen-knopf">${ZEICHEN[n]}</i>`;
// Immer nur einer, in der Reihenfolge, in der man es braucht. da(K, H): gelernt (so lange wie dauer); wann: erst dann zeigen;
// zeig: dieser Knopf pulsiert dabei auf dem Handy
const hinten = K => { const G = K.G, x = K.S.fuss.x - G.p.x, z = K.S.fuss.z - G.p.z; return (x * Math.sin(G.gier) + z * Math.cos(G.gier)) / Math.max(1, Math.hypot(x, z)) < -0.25; };
const stickSeite = K => Math.abs(K.eingabe.achse.x) > 0.35 || K.eingabe.taste('KeyA') || K.eingabe.taste('KeyD');
const HINWEISE = [
  { zeig: 'stick', maus: () => `${k('W')}${k('A')}${k('S')}${k('D')} laufen`, touch: () => 'Linker Daumen: laufen', pad: () => '{links} laufen', wann: K => !K.etappe, da: K => K.etappe > 0 || !K.S.amBoden || Math.hypot(K.S.v.x, K.S.v.z) > 3, dauer: 0.35 },
  { zeig: 'seil', maus: () => `Auf einen Baum zielen, ${k('linke Maus')} und ${k('rechte Maus')} halten`, touch: () => `${z('seil')} halten`, pad: () => '{L2} und {R2} halten', da: (K, H) => H.haengt, dauer: 0.6 },
  { zeig: 'stick', maus: () => `${k('A')} und ${k('D')} lenken den Flug`, touch: () => 'Weiter halten. Linker Daumen zur Seite: lenken', pad: () => 'Weiter halten. {links} zur Seite: lenken', wann: K => !K.S.amBoden, da: K => K.etappe > 1 || (!K.S.amBoden && stickSeite(K)), dauer: 0.7, hoechstens: 6 },
  { zeig: 'hieb', maus: () => `${k('E')} zerschlägt die Maske`, touch: () => `${z('hieb')} zerschlägt die Maske`, pad: () => '{R1} zerschlägt die Maske', wann: K => !K.etappe && K.uebung.some(u => u.zustand === 'an' && u.p.distanceTo(K.brust) < 60), da: K => K.etappe > 0 || K.uebung.some(u => u.zustand !== 'an'), dauer: 0, hoechstens: 9 },
  { zeig: 'sprung', maus: () => `${k('Leertaste')} in der Luft: Gas`, touch: () => `${z('gas')} in der Luft: Gas`, pad: () => '{L1} in der Luft: Gas', wann: K => !K.S.amBoden && K.phase !== 'kampf', da: (K, H) => !!H.stoss || H.gasAn || K.etappe > 1, dauer: 0, hoechstens: 7 },
  { zeig: 'stick', maus: () => `${k('A')} oder ${k('D')} halten: flieg um ihn herum`, touch: () => 'Daumen zur Seite halten: flieg um ihn herum', pad: () => '{links} zur Seite: flieg um ihn herum', wann: K => K.phase === 'kampf', da: K => K.etappe > 1 || K.G.kerben > 0 || (K.phase === 'kampf' && hinten(K)), dauer: 0 },
  { zeig: 'hieb', maus: () => `Jetzt auf den Nacken zu, dann ${k('E')}`, touch: () => `Daumen nach vorn auf den Nacken zu, dann ${z('hieb')}`, pad: () => 'Auf den Nacken zu, dann {R1}', wann: K => K.phase === 'kampf' && hinten(K), da: K => K.etappe > 1 || K.G.kerben > 0, dauer: 0 },
  { alle: () => 'Er springt. Lenk zur Seite, danach liegt er lange da', wann: K => K.phase === 'kampf' && K.G.name === 'vier', da: K => K.etappe > 2 || K.G.kerben > 0, dauer: 0 },
  { alle: () => 'Der Schleier deckt ihren Nacken. Bleib hinter ihr, bis sie singt', wann: K => K.phase === 'kampf' && K.G.name === 'weide', da: K => K.etappe > 3 || K.G.kerben > 0 || K.G.zone('Nacken').zustand === 'an', dauer: 0 },
  { alle: () => 'Sein Hals ist oben offen. Flieg über ihn, oder brich ihm beide Knie', wann: K => K.phase === 'kampf' && K.G.name === 'hoch', da: K => K.etappe > 4 || K.G.kerben > 0 || K.G.zone('Knie_L').zustand === 'zerschlagen' || K.G.zone('Knie_R').zustand === 'zerschlagen', dauer: 0 },
  { alle: () => 'Ist der Nacken geschützt, brich ihm ein Knie', wann: K => K.phase === 'kampf' && K.G.knie && K.G.zone('Nacken').zustand !== 'an' && !K.G.kniet, da: K => K.etappe > 5 || K.G.zone('Knie_L').zustand === 'zerschlagen' || K.G.zone('Knie_R').zustand === 'zerschlagen', dauer: 0 },
  { alle: () => 'Eine Haube deckt ihren Nacken. Greift sie in die Wand, schneid ihr das Handgelenk auf', wann: K => K.phase === 'kampf' && K.G.gelenke && K.G.zone('Nacken').zustand !== 'an', da: K => K.G.gelenke && (K.G.kerben > 0 || K.G.zone('Nacken').zustand === 'an'), dauer: 0 },
  { alle: () => 'Drei Stränge halten ihn. Kapp einen über seinen Schultern, dann liegt der Nacken frei', wann: K => K.phase === 'kampf' && K.G.straenge && K.G.zone('Nacken').zustand !== 'an', da: K => K.G.straenge && K.G.paar.some(n => K.G.zone(n).zustand === 'zerschlagen'), dauer: 0 },
  { alle: () => 'Seine Hände decken den Nacken. Zerschlag ihm eine Maske am Hinterkopf', wann: K => K.phase === 'kampf' && K.G.masken && K.G.zone('Nacken').zustand !== 'an', da: K => K.G.masken && K.G.paar.some(n => K.G.zone(n).zustand === 'zerschlagen'), dauer: 0 },
];

export class Kampfanzeige {
  constructor(kampf) {
    this.K = kampf; this.H = kampf.haken; this.z = {}; this.blinkt = false; this.nr = 0; this.daT = 0; this._v = new T.Vector3(); this._r = new T.Vector3();
    const e = this.el = document.createElement('div'); e.id = 'kampf';
    e.innerHTML = `<div class="stand"><div class="herzen">${'<i></i>'.repeat(4)}</div><div class="gas"><i></i></div></div>
      <div class="gegner"><b></b><div class="kerben"><u></u>${'<i></i>'.repeat(4)}<u></u><u></u></div></div>
      <div class="marke"></div><div class="pfeil"><i></i></div><div class="tipp"></div><div class="zeile-gross"><b></b><span></span></div>
      <div class="griff"><b></b><div><i></i></div></div><div class="titel"><b></b><span></span></div><div class="weiss"></div><div class="rot"></div><div class="balken-o"></div><div class="balken-u"></div><div class="skip"></div><div class="satz"><b></b><span></span></div><div class="ziel"><i></i><span></span></div><div class="logo"><b></b><span></span></div>
      <div class="ende"><b></b><span></span><p></p><nav><button type="button" class="haupt" data-e="weiter" hidden></button><button type="button" class="haupt" data-e="noch">Noch einmal</button><button type="button" data-e="menue">Hauptmenü</button><button type="button" data-e="a" hidden></button><button type="button" data-e="b" hidden></button></nav></div>`;
    document.body.appendChild(e); const $ = s => e.querySelector(s);
    this.t = { herzen: [...e.querySelectorAll('.herzen i')], gas: $('.gas i'), gasBox: $('.gas'), gegner: $('.gegner'), name: $('.gegner b'), kerben: [...e.querySelectorAll('.kerben i')], knie: [...e.querySelectorAll('.kerben u')], marke: $('.marke'), pfeil: $('.pfeil'), tipp: $('.tipp'), zeile: $('.zeile-gross'), griff: $('.griff'), titel: $('.titel'), weiss: $('.weiss'), rot: $('.rot'), skip: $('.skip'), satz: $('.satz'), ziel: $('.ziel'), logo: $('.logo'), ende: $('.ende') };
    this.t.ende.querySelector('[data-e=weiter]').addEventListener('click', () => this.weiter()); this.t.ende.querySelector('[data-e=noch]').addEventListener('click', () => this.nochmal()); this.t.ende.querySelector('[data-e=menue]').addEventListener('click', () => document.querySelector('#zumMenue').click());
    for (const n of 'ab') this.t.ende.querySelector(`[data-e=${n}]`).addEventListener('click', () => { const f = this.beiWahl; this.wahlAus(); f?.(n); });
    $('.logo b').innerHTML = NAMEN.titel + '<svg class="lauf" aria-hidden="true"><use href="#lauf"/></svg>'; $('.logo span').textContent = NAMEN.titelUnter; this.schlange = []; this.satzT = 0; this.blut = new Blutbild(e);
  }
  setze(n, w, f) { if (this.z[n] !== w) { this.z[n] = w; f(w); } }
  klasse(el, c, an) { this.setze(c + el.className.split(' ')[0], an, w => el.classList.toggle(c, w)); }
  neustart(el, c = 'da') { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
  neu() { this.wahlAus(); this.abspannAus(); this.kampf(this.K.phase === 'kampf'); this.t.ende.classList.remove('da'); document.body.classList.remove('kampf-ende'); this.el.classList.remove('verloren'); this.griff(null); this.t.zeile.classList.remove('da'); }
  kampf(an) { this.t.name.textContent = this.name_ || ''; this.t.gegner.classList.toggle('da', an); }
  name(a) { this.name_ = a; this.t.name.textContent = a; }
  logo() { this.neustart(this.t.logo); }
  ort(a, b) { const o = document.querySelector('#ort'); o.querySelector('b').textContent = a; o.querySelector('span').textContent = b; o.classList.remove('da'); void o.offsetWidth; o.classList.add('da'); this.ruhe = 3.4; }
  // Satz unten: mit Sprecher im Spiel (nacheinander, Dauer nach Länge) oder ohne im Vorspann
  sagen(wer, saetze, ab = 0) { this.schlange = saetze.map((t, i) => ({ wer, t, ab: i ? 0.5 : ab })); this.satzT = 0; this.t.satz.classList.remove('da'); this.satz = null; }
  still() { this.schlange = []; this.satz = null; this.t.satz.classList.remove('da'); }
  untertitel(t) { this.setze('unter', t, w => { this.t.satz.classList.toggle('szene', !!w); if (w) { this.t.satz.querySelector('b').textContent = ''; this.t.satz.querySelector('span').textContent = w; } this.t.satz.classList.toggle('da', !!w); }); }
  reden(dt) {
    if (this.K.regie) return; const e = this.t.satz;
    if (this.satz) { if ((this.satzT -= dt) <= 0) { this.satz = null; e.classList.remove('da'); } return; }
    const q = this.schlange[0]; if (!q || (q.ab -= dt) > 0) return; this.schlange.shift(); this.satz = q; this.satzT = 1.6 + q.t.length * 0.052; e.classList.remove('szene'); e.querySelector('b').textContent = q.wer; e.querySelector('span').textContent = q.t; e.classList.add('da');
  }
  titelAus() { this.t.titel.classList.remove('da'); }          // harter Schnitt: der Titel ist mit weg
  titel(a, b) { this.name_ = a; this.t.titel.classList.toggle('lang', a.length > 6); this.t.titel.querySelector('b').textContent = a; this.t.titel.querySelector('span').textContent = b; this.t.name.textContent = a; this.neustart(this.t.titel); }
  zeile(a, b = '') { const e = this.t.zeile; e.querySelector('b').textContent = a; e.querySelector('span').textContent = b; this.neustart(e); }
  kerbe() { this.neustart(this.t.gegner, 'traf'); }
  spritzen(st) { this.blut.spritzen(st); }
  getroffen() { this.blinkt = true; this.neustart(this.t.rot); }
  schnitt(p) { const v = this._v.copy(p).project(this.K.kam.k); if (v.z > 1) return; this.t.weiss.style.setProperty('--x', ((v.x + 1) * 50).toFixed(1) + '%'); this.t.weiss.style.setProperty('--y', ((1 - v.y) * 50).toFixed(1) + '%'); this.t.weiss.style.setProperty('--w', (Math.random() * 50 - 25).toFixed(0) + 'deg'); this.neustart(this.t.weiss); }
  griff(u, rest = 0) { this.setze('griffAn', u != null, w => { this.t.griff.classList.toggle('da', w); if (w) this.t.griff.querySelector('b').innerHTML = this.text({ maus: () => k('E') + ' schnell drücken', touch: () => z('hieb') + ' schnell tippen', pad: () => '{R1} schnell drücken' }); }); if (u != null) { this.t.griff.style.setProperty('--u', Math.min(1, u)); this.t.griff.style.setProperty('--r', Math.max(0, rest)); } }
  gefahr(a) { this.gefahrT = 1.1; this.gefahrArt = a.art; }
  szene(an, weg = true) { this.el.classList.toggle('szene', an); this.t.skip.innerHTML = an && weg ? this.text({ maus: () => 'Klicken: überspringen', touch: () => 'Tippen: überspringen', pad: () => '{A} überspringen' }) : ''; }
  text(h) { const a = art(); return a === 'pad' && h.pad ? padText(h.pad()) : (h[a] || h.alle)(); }
  sieg(s, satz = '', titel = '') { if (this.t.ende.classList.contains('da')) return; const { id } = this.K.E, best = bestLesen(id); if (!best || s < best) bestMerken(s, id); const e = this.t.ende, n = ETAPPEN[this.K.etappe + 1], w = e.querySelector('[data-e=weiter]'); e.querySelector('b').textContent = titel || `${NAMEN[id]} ist erlöst`; w.hidden = !n; if (n) w.textContent = `Weiter nach ${NAMEN[n.welt]}`; e.querySelector('[data-e=noch]').classList.toggle('haupt', !n); e.querySelector('span').textContent = `Zeit ${zeit(s)}${best && s >= best ? ' · Bestzeit ' + zeit(best) : best ? ' · neue Bestzeit' : ''}`; e.querySelector('p').textContent = satz; e.classList.add('da'); document.body.classList.add('kampf-ende'); this.K.immer = true; if (this.K.eingabe.gefangen) this.K.eingabe.loesen(); }   // Maus frei für die zwei Knöpfe, die Szene läuft weiter
  // Die Wahl am Schluss: zwei Knöpfe, beide gleich groß, sonst nichts. beiWahl('a' | 'b')
  wahl(titel, satz, a, b, beiWahl) { const e = this.t.ende, k = n => e.querySelector(`[data-e=${n}]`); this.beiWahl = beiWahl; e.querySelector('b').textContent = titel; e.querySelector('span').textContent = satz; e.querySelector('p').textContent = ''; for (const n of ['weiter', 'noch', 'menue']) k(n).hidden = true; k('a').hidden = k('b').hidden = false; k('a').textContent = a; k('b').textContent = b; e.classList.add('da', 'wahl'); document.body.classList.add('kampf-ende'); this.K.immer = true; if (this.K.eingabe.gefangen) this.K.eingabe.loesen(); }
  wahlAus() { const e = this.t.ende; this.beiWahl = null; e.classList.remove('da', 'wahl'); for (const n of ['noch', 'menue']) e.querySelector(`[data-e=${n}]`).hidden = false; for (const n of 'ab') e.querySelector(`[data-e=${n}]`).hidden = true; document.body.classList.remove('kampf-ende'); }
  // Abspann: Zeilen ziehen langsam hoch
  abspann(zeilen) { let e = this.rolle; if (!e) { e = this.rolle = document.createElement('div'); e.className = 'abspann'; this.el.appendChild(e); } e.textContent = ''; for (const [a, b] of zeilen) { const q = document.createElement('div'), t = document.createElement('b'), u = document.createElement('span'); t.textContent = a; u.textContent = b || ''; q.append(t, u); e.appendChild(q); } this.neustart(e); }
  abspannAus() { this.rolle?.classList.remove('da'); }
  verloren(gefressen = false) { this.el.classList.add('verloren'); this.zeile(gefressen ? 'Gefressen' : this.K.ort.verloren || 'Der Wald behält dich', 'Gleich noch einmal'); }
  // Nächste Welt: Seite neu laden, damit der Speicher der alten frei wird (iPhone). Der Stand ist schon gemerkt
  weiter() { const q = new URLSearchParams(location.search), n = this.K.etappe + 1; for (const k of ['ohnefang', 'etappe']) q.delete(k); q.set('direkt', ''); if (standLesen() !== n) q.set('etappe', ETAPPEN[n].id); verlassenErlauben(); location.search = q.toString().replace(/=(&|$)/g, '$1'); }
  nochmal() { this.t.ende.classList.remove('da'); document.body.classList.remove('kampf-ende'); this.K.immer = false; this.K.szeneAus(); this.K.neu(); this.K.eingabe.fangen(); }

  bild(dt) {
    const K = this.K, H = this.H, G = K.G, T0 = this.t, cam = K.kam.k; if (K.schonT <= 0) this.blinkt = false;
    this.setze('herzen', K.herzen, n => { T0.herzen.forEach((h, i) => h.classList.toggle('leer', i >= n)); this.el.classList.toggle('knapp', n === 1); });
    this.blut.leben(K.phase === 'kampf' || K.phase === 'verloren' ? K.herzen : 4);
    this.setze('gas', Math.round(H.gas * 100), n => T0.gas.style.setProperty('--u', n / 100)); this.setze('leer', H.leer, w => T0.gasBox.classList.toggle('leer', w)); this.setze('gasAn', H.gasAn, w => T0.gasBox.classList.toggle('an', w));
    this.setze('kerben', G.id + G.kerben, () => T0.kerben.forEach((h, i) => { h.hidden = i >= G.kerbenVoll; h.classList.toggle('weg', i < G.kerben); })); this.setze('knie', G.straenge ? 3 : G.masken || (G.knie && G.name === 'omen') ? 2 : 0, n => T0.knie.forEach((u, i) => { u.hidden = i >= n; }));
    G.paar.forEach((n, i) => this.setze('paar' + i, G.zone(n).zustand, w => T0.knie[i].classList.toggle('weg', w === 'zerschlagen')));
    // Marke: klein auf jeder Schwachstelle in Sicht wäre zu viel, darum nur auf dem Ziel des nächsten Hiebs, sonst blass auf der nächsten (deutlich, wenn sie nur kurz offen liegt)
    const b = innerWidth, h = innerHeight, ziel = K.ziel || (K.phase === 'kampf' && !K.regie ? G.schwachstellen.map(n => G.zone(n)).filter(q => q.zustand === 'an' && (q.name !== 'Nacken' || G.kniet || !G.knie || G.name !== 'omen')).sort((x, y) => x.p.distanceToSquared(K.brust) - y.p.distanceToSquared(K.brust))[0] : null); let da = false;
    if (ziel && !K.griffT && !K.regie) { const v = this._v.copy(ziel.p).project(cam); da = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; if (da) T0.marke.style.transform = `translate(${((v.x + 1) / 2 * b).toFixed(1)}px, ${((1 - v.y) / 2 * h).toFixed(1)}px)`; }
    this.setze('marke', da ? (K.ziel ? (ziel.name === 'Nacken' && !G.kniet && K.tempo3.length() < K.G.schwelle ? 'langsam' : 'bereit') : G.gelenke || G.masken || G.straenge ? 'auf' : 'fern') : '', w => { T0.marke.className = 'marke ' + w; });
    // Pfeil: Angriff kommt, der Riese ist nicht im Bild
    this.gefahrT = Math.max(0, (this.gefahrT || 0) - dt); let pf = false;
    if (this.gefahrT > 0 && K.phase === 'kampf') { const v = this._v.set(G.p.x, 16, G.p.z).applyMatrix4(cam.matrixWorldInverse); if (v.z > -4 || Math.abs(v.x / v.z) > 1.1) { pf = true; T0.pfeil.style.transform = `rotate(${(Math.atan2(v.x, v.z > 0 ? -1 : -v.z) * 57.3 + (v.z > 0 && Math.abs(v.x) < 3 ? 180 : 0)).toFixed(0)}deg)`; } }
    this.setze('pfeil', pf, w => T0.pfeil.classList.toggle('da', w));
    this.wegweiser(b, h, cam); this.reden(dt); this.hinweise(dt);
  }
  // Marke zum nächsten Ziel mit Entfernung; liegt es außerhalb des Bildes, klebt sie am Rand
  wegweiser(b, h, cam) {
    const K = this.K, w = !K.regie && !K.griffT ? K.wohin : null, e = this.t.ziel; this.setze('zielDa', !!w, q => e.classList.toggle('da', q)); if (!w) return;
    const m = Math.round(w.distanceTo(K.brust)), v = this._v.copy(w).applyMatrix4(cam.matrixWorldInverse), hinten = v.z > -0.1; v.copy(w).project(cam); if (hinten) { v.x *= -1; v.y = -0.6; const l = Math.abs(v.x); v.x = v.x / Math.max(0.01, l) * 2; }
    const x = Math.max(-0.86, Math.min(0.86, v.x)), y = Math.max(art() === 'touch' && Math.abs(x) > 0.42 ? 0.2 : -0.5, Math.min(0.74, v.y));   // nicht unter Stick und Knöpfe
    e.style.transform = `translate(${((x + 1) / 2 * b).toFixed(1)}px, ${((1 - y) / 2 * h).toFixed(1)}px)`; this.setze('zielM', m, q => { e.querySelector('span').textContent = q + ' m'; });
  }
  hinweise(dt) {
    const K = this.K; let q = HINWEISE[this.nr], da = false;
    while (q && q.da(K, this.H) && (this.daT += dt) >= q.dauer) { this.nr++; this.daT = 0; this.ruhe = 0.5; q = HINWEISE[this.nr]; }
    this.ruhe = Math.max(0, (this.ruhe || 0) - dt); if (q && this.ruhe <= 0 && !K.regie && K.eingabe.gefangen && !K.griffT && K.phase !== 'verloren' && K.phase !== 'ende' && !this.satz && (!q.wann || q.wann(K))) da = true;
    // was man nach ein paar Sekunden nicht ausprobiert, blockiert die nächsten Hinweise nicht
    if (da && q.hoechstens && (this.zeigT = (this.zeigNr === this.nr ? this.zeigT : 0) + dt) > q.hoechstens) { this.nr++; this.daT = 0; this.ruhe = 0.5; da = false; } this.zeigNr = this.nr;
    if (da) this.setze('tippText', this.nr + art(), () => { this.t.tipp.innerHTML = this.text(q); }); this.setze('tipp', da, w => this.t.tipp.classList.toggle('da', w));
    this.setze('zeig', da && q.zeig || '', w => { document.body.dataset.zeig = w; });
  }
}
