// Anzeige im Riesenkampf: Herzen und Gas unten in der Mitte, oben Name mit Kerben und Knien, Marke auf der Schwachstelle, Pfeil
// für Angriffe von außerhalb des Bildes, Zeilen und Szenen-Balken. Hinweise führen in der Reihenfolge, in der man sie braucht.
import * as T from 'drei';
import { art } from './geraet.js?v=v0.17';
import { ZEICHEN } from './touch.js?v=v0.17';
import { padText } from './pad.js?v=v0.17';
import { RUHE } from './ruhe.js?v=v0.17';

const k = t => `<kbd>${t}</kbd>`, z = n => `<i class="zeichen-knopf">${ZEICHEN[n]}</i>`, zeit = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// da(K, H): gelernt; wann: erst dann zeigen
const HINWEISE = [
  { maus: () => `${k('linke Maus')} linkes Seil, ${k('rechte Maus')} rechtes Seil`, touch: () => `${z('seilL')}${z('seilR')} halten: Daumen dazwischen wirft beide Seile`, pad: () => '{L2} linkes Seil, {R2} rechtes Seil', da: (K, H) => H.seiten.every(q => q.dran), dauer: 0.7 },
  { maus: () => `${k('Leertaste')} in der Luft halten: Gas`, touch: () => 'Am Seil den linken Daumen ganz nach vorn: Gas', pad: () => '{L1} in der Luft halten: Gas', da: (K, H) => H.gasAn, dauer: 0.7 },
  { alle: () => 'Er schläft. Flieg näher heran', wann: K => K.phase === 'schlaf', da: K => K.phase !== 'schlaf', dauer: 0 },
  { maus: () => `Hellgrüne Stellen sind schwach. Heranfliegen, dann ${k('E')}`, touch: () => `Hellgrüne Stellen sind schwach. Heranfliegen, dann ${z('hieb')}`, pad: () => 'Hellgrüne Stellen sind schwach. Heranfliegen, dann {R1}', wann: K => K.phase === 'kampf', da: K => K.G.kerben > 0 || K.G.zone('Knie_L').zustand === 'zerschlagen' || K.G.zone('Knie_R').zustand === 'zerschlagen', dauer: 0 },
  { alle: () => 'Brich beide Knie, dann liegt der Nacken offen', wann: K => K.phase === 'kampf', da: K => K.G.kniet || K.G.kerben > 0, dauer: 0 },
  { alle: () => 'Jetzt der Nacken!', wann: K => K.phase === 'kampf' && K.G.kniet, da: K => K.G.kerben > 0, dauer: 0 },
];

export class Kampfanzeige {
  constructor(kampf) {
    this.K = kampf; this.H = kampf.haken; this.z = {}; this.blinkt = false; this.nr = 0; this.daT = 0; this._v = new T.Vector3(); this._r = new T.Vector3();
    const e = this.el = document.createElement('div'); e.id = 'kampf';
    e.innerHTML = `<div class="stand"><div class="herzen">${'<i></i>'.repeat(4)}</div><div class="gas"><i></i></div></div>
      <div class="gegner"><b></b><div class="kerben"><u></u>${'<i></i>'.repeat(3)}<u></u></div></div>
      <div class="marke"></div><div class="pfeil"><i></i></div><div class="tipp"></div><div class="zeile-gross"><b></b><span></span></div>
      <div class="griff"><b></b><div><i></i></div></div><div class="titel"><b></b><span></span></div><div class="weiss"></div><div class="rot"></div><div class="balken-o"></div><div class="balken-u"></div><div class="skip"></div>
      <div class="ende"><b></b><span></span><p></p><button type="button" class="punkt"></button></div>`;
    document.body.appendChild(e); const $ = s => e.querySelector(s);
    this.t = { herzen: [...e.querySelectorAll('.herzen i')], gas: $('.gas i'), gasBox: $('.gas'), gegner: $('.gegner'), name: $('.gegner b'), kerben: [...e.querySelectorAll('.kerben i')], knie: [...e.querySelectorAll('.kerben u')], marke: $('.marke'), pfeil: $('.pfeil'), tipp: $('.tipp'), zeile: $('.zeile-gross'), griff: $('.griff'), titel: $('.titel'), weiss: $('.weiss'), rot: $('.rot'), skip: $('.skip'), ende: $('.ende') };
    this.t.ende.querySelector('button').addEventListener('click', () => this.nochmal());
  }
  setze(n, w, f) { if (this.z[n] !== w) { this.z[n] = w; f(w); } }
  klasse(el, c, an) { this.setze(c + el.className.split(' ')[0], an, w => el.classList.toggle(c, w)); }
  neustart(el, c = 'da') { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
  neu() { this.kampf(this.K.phase === 'kampf'); this.t.ende.classList.remove('da'); document.body.classList.remove('kampf-ende'); this.el.classList.remove('verloren'); this.griff(null); this.t.zeile.classList.remove('da'); }
  kampf(an) { this.t.name.textContent = this.name || ''; this.t.gegner.classList.toggle('da', an); }
  titel(a, b) { this.name = a; this.t.titel.querySelector('b').textContent = a; this.t.titel.querySelector('span').textContent = b; this.t.name.textContent = a; this.neustart(this.t.titel); }
  zeile(a, b = '') { const e = this.t.zeile; e.querySelector('b').textContent = a; e.querySelector('span').textContent = b; this.neustart(e); }
  kerbe() { this.neustart(this.t.gegner, 'traf'); }
  getroffen() { this.blinkt = true; this.neustart(this.t.rot); }
  schnitt(p) { const v = this._v.copy(p).project(this.K.kam.k); if (v.z > 1) return; this.t.weiss.style.setProperty('--x', ((v.x + 1) * 50).toFixed(1) + '%'); this.t.weiss.style.setProperty('--y', ((1 - v.y) * 50).toFixed(1) + '%'); this.t.weiss.style.setProperty('--w', (Math.random() * 50 - 25).toFixed(0) + 'deg'); this.neustart(this.t.weiss); }
  griff(u, rest = 0) { this.setze('griffAn', u != null, w => { this.t.griff.classList.toggle('da', w); if (w) this.t.griff.querySelector('b').innerHTML = this.text({ maus: () => k('E') + ' schnell drücken', touch: () => z('hieb') + ' schnell tippen', pad: () => '{R1} schnell drücken' }); }); if (u != null) { this.t.griff.style.setProperty('--u', Math.min(1, u)); this.t.griff.style.setProperty('--r', Math.max(0, rest)); } }
  gefahr(a) { this.gefahrT = 1.1; this.gefahrArt = a.art; }
  szene(an) { this.el.classList.toggle('szene', an); this.t.skip.innerHTML = an ? this.text({ maus: () => 'Klicken: überspringen', touch: () => 'Tippen: überspringen', pad: () => '{A} überspringen' }) : ''; }
  text(h) { const a = art(); return a === 'pad' && h.pad ? padText(h.pad()) : (h[a] || h.alle)(); }
  sieg(s) { if (this.t.ende.classList.contains('da')) return; let best = 0; try { best = +localStorage.getItem('vaultline.omen') || 0; if (!best || s < best) localStorage.setItem('vaultline.omen', String(s)); } catch (e) { /* ohne Speicher */ } const e = this.t.ende; e.querySelector('b').textContent = 'Erlöst'; e.querySelector('span').textContent = `Zeit ${zeit(s)}${best && s >= best ? ' · Bestzeit ' + zeit(best) : best ? ' · neue Bestzeit' : ''}`; e.querySelector('p').textContent = ''; e.querySelector('button').textContent = 'Noch einmal'; e.classList.add('da'); document.body.classList.add('kampf-ende'); }
  verloren() { this.el.classList.add('verloren'); this.zeile('Der Wald behält dich', 'Gleich noch einmal'); }
  nochmal() { this.t.ende.classList.remove('da'); document.body.classList.remove('kampf-ende'); this.K.szeneAus(); this.K.neu(true); }

  bild(dt) {
    const K = this.K, H = this.H, G = K.G, T0 = this.t, cam = K.kam.k; if (K.schonT <= 0) this.blinkt = false;
    this.setze('herzen', K.herzen, n => { T0.herzen.forEach((h, i) => h.classList.toggle('leer', i >= n)); this.el.classList.toggle('knapp', n === 1); });
    this.setze('gas', Math.round(H.gas * 100), n => T0.gas.style.setProperty('--u', n / 100)); this.setze('leer', H.leer, w => T0.gasBox.classList.toggle('leer', w)); this.setze('gasAn', H.gasAn, w => T0.gasBox.classList.toggle('an', w));
    this.setze('kerben', G.kerben, n => T0.kerben.forEach((h, i) => h.classList.toggle('weg', i < n)));
    ['Knie_L', 'Knie_R'].forEach((n, i) => this.setze(n, G.zone(n).zustand, w => T0.knie[i].classList.toggle('weg', w === 'zerschlagen')));
    // Marke: klein auf jeder Schwachstelle in Sicht wäre zu viel, darum nur auf dem Ziel des nächsten Hiebs, sonst blass auf der nächsten
    const b = innerWidth, h = innerHeight, ziel = K.ziel || (K.phase === 'kampf' && !K.regie ? ['Nacken', 'Knie_L', 'Knie_R'].map(n => G.zone(n)).filter(q => q.zustand === 'an' && (q.name !== 'Nacken' || G.kniet)).sort((x, y) => x.p.distanceToSquared(K.brust) - y.p.distanceToSquared(K.brust))[0] : null); let da = false;
    if (ziel && K.phase === 'kampf' && !K.griffT) { const v = this._v.copy(ziel.p).project(cam); da = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; if (da) T0.marke.style.transform = `translate(${((v.x + 1) / 2 * b).toFixed(1)}px, ${((1 - v.y) / 2 * h).toFixed(1)}px)`; }
    this.setze('marke', da ? (K.ziel ? (ziel.name === 'Nacken' && !G.kniet && K.tempo3.length() < 20 ? 'langsam' : 'bereit') : 'fern') : '', w => { T0.marke.className = 'marke ' + w; });
    // Pfeil: Angriff kommt, der Riese ist nicht im Bild
    this.gefahrT = Math.max(0, (this.gefahrT || 0) - dt); let pf = false;
    if (this.gefahrT > 0 && K.phase === 'kampf') { const v = this._v.set(G.p.x, 16, G.p.z).applyMatrix4(cam.matrixWorldInverse); if (v.z > -4 || Math.abs(v.x / v.z) > 1.1) { pf = true; T0.pfeil.style.transform = `rotate(${(Math.atan2(v.x, v.z > 0 ? -1 : -v.z) * 57.3 + (v.z > 0 && Math.abs(v.x) < 3 ? 180 : 0)).toFixed(0)}deg)`; } }
    this.setze('pfeil', pf, w => T0.pfeil.classList.toggle('da', w));
    this.hinweise(dt);
  }
  hinweise(dt) {
    const K = this.K; let q = HINWEISE[this.nr], da = false;
    while (q && q.da(K, this.H) && (this.daT += dt) >= q.dauer) { this.nr++; this.daT = 0; this.ruhe = 0.5; q = HINWEISE[this.nr]; }
    this.ruhe = Math.max(0, (this.ruhe || 0) - dt); if (q && this.ruhe <= 0 && !K.regie && K.eingabe.gefangen && !K.griffT && K.phase !== 'verloren' && (!q.wann || q.wann(K))) da = true;
    if (da) this.setze('tippText', this.nr + art(), () => { this.t.tipp.innerHTML = this.text(q); }); this.setze('tipp', da, w => this.t.tipp.classList.toggle('da', w));
  }
}
