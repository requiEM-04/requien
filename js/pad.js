// Controller. Ziel: beide Daumen bleiben auf den Sticks, darum liegt jede Bewegung auch oben an den Schultertasten:
//   L2 linkes Seil, R2 rechtes Seil (halten) · L1 oder A Springen und Gas · R1 oder X Klingen · B Slide am Boden, Dash in der Luft
//   linker Stick läuft stufenlos bis Renntempo · rechter Stick schaut · R3 Kamera hinter die Figur · Steuerkreuz Kamera nah/fern
//   Menü-Taste Pause · Ansicht-Taste Steuerung
// Knöpfe drücken dieselben Tasten wie Tastatur und Finger (druecker.js), der linke Stick geht als eingabe.achse hinein.
// Rechter Stick: kleine Ausschläge zielen genau, große drehen schnell; am Anschlag gehalten legt die Kamera noch zu (Kehren).
// Menüs: Stick oder Steuerkreuz wählt, A nimmt, B geht zurück, L1/R1 blättert in der Pause (padmenue.js).
// Nummern und Achsen nach dem „standard mapping“ der Gamepad-API. Safari meldet den Controller erst nach einem Knopfdruck.
import { PAD, TOUCH, geraetSetzen } from './geraet.js?v=r0.1';
import { RUHE } from './ruhe.js?v=r0.1';
import { Druecker } from './druecker.js?v=r0.1';

export const K = { A: 0, B: 1, X: 2, Y: 3, L1: 4, R1: 5, L2: 6, R2: 7, ANSICHT: 8, MENUE: 9, L3: 10, R3: 11, HOCH: 12, RUNTER: 13, LINKS: 14, RECHTS: 15 };
const AKTION = { [K.A]: 'sprung', [K.L1]: 'sprung', [K.R2]: 'haken', [K.R1]: 'haken', [K.L2]: 'tempo', [K.X]: 'tempo', [K.B]: 'tempo' };
// Riesenkampf (kampf.js): je Schulter ein Seil, Gas und Klingen darüber
const AKTION_KAMPF = { [K.L2]: 'seilL', [K.R2]: 'seilR', [K.L1]: 'sprung', [K.A]: 'sprung', [K.R1]: 'hieb', [K.X]: 'hieb', [K.B]: 'tempo' };
const AN = 0.3, AUS = 0.18;              // Abzüge: früh drücken, etwas später loslassen, damit das Seil nicht flattert
const TOT_L = 0.16, VOLL_L = 0.88, TOT_R = 0.1, VOLL_R = 0.96;   // Stick: innen Ruhe, außen schon voll (abgenutzte Sticks erreichen 1 nicht)
const GIER = 3.5, NICK = 2.1, SCHUB = 1.9;   // rad/s bei vollem Ausschlag, dazu nach 0,12 s am Anschlag
const klemm01 = x => Math.max(0, Math.min(1, x));

// ---------- Beschriftung je Hersteller ----------
const form = d => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
const PS = [form('M4 4l8 8M12 4l-8 8'), form('M8 3a5 5 0 1 0 0 10a5 5 0 1 0 0-10'), form('M3.5 3.5h9v9h-9z'), form('M8 3l5.5 9.5h-11z')];
const NAMEN = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', form('M3 3h7v7h-7zM6 10v3h7v-7h-3'), form('M3 4h10M3 8h10M3 12h10')],
  ps: [...PS, 'L1', 'R1', 'L2', 'R2', 'Create', 'Options'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+'],
};
let typ = 'xbox';
export const padTyp = () => typ;
const typAus = id => /054c|dual ?(shock|sense)|playstation|\bps[345]\b/i.test(id) ? 'ps' : /057e|nintendo|joy-?con|switch|pro controller/i.test(id) ? 'nintendo' : 'xbox';
// Knopf als Bild: nr = Nummer oder 'links' / 'rechts' für die Sticks
export function padZeichen(nr) {
  if (nr === 'links' || nr === 'rechts') return `<i class="pad-taste stick">${nr === 'links' ? 'L' : 'R'}</i>`;
  if (nr === K.R3) return '<i class="pad-taste stick druck">R</i>';
  if (nr >= 12) return `<i class="pad-taste kreuz">${form('M6 2h4v4h4v4h-4v4h-4v-4h-4v-4h4z')}</i>`;
  return `<i class="pad-taste ${nr < 4 ? 'rund k' + nr + ' ' + typ : 'eckig'}">${NAMEN[typ][nr]}</i>`;
}
// Text mit {A}, {R2}, {links} … → Zeichen; alle Elemente mit data-pad-text
export const padText = t => t.replace(/\{(\w+)\}/g, (_, k) => padZeichen(K[k] ?? k));
export function padTexte(wurzel = document) { for (const e of wurzel.querySelectorAll('[data-pad-text]')) e.innerHTML = padText(e.dataset.padText); }

// ---------- Lesen ----------
// Zustand nach dem letzten Lesen: unten[nr], neu und los (Nummern in diesem Bild), Sticks nach der Ruhezone
export const Z = { da: false, unten: [], neu: [], los: [], l: { x: 0, y: 0, r: 0 }, r: { x: 0, y: 0, r: 0 }, roh: { x: 0, y: 0 } };
const ruhig = new Map();                 // ohne „standard mapping“ zählen Achsen erst, wenn sie einmal nahe der Mitte waren (falsch gemeldete Achsen hängen fest)
let nummer = -1, kennung = '';

const stick = (ziel, x, y, tot, voll) => { const l = Math.hypot(x, y), r = klemm01((l - tot) / (voll - tot)); ziel.r = r; ziel.x = l ? x / l * r : 0; ziel.y = l ? y / l * r : 0; };
const wert = b => b ? (typeof b === 'number' ? b : b.value || (b.pressed ? 1 : 0)) : 0;
const achse = (p, i) => { const v = p.axes[i] || 0; if (p.mapping === 'standard') return v; const s = p.index + ':' + i; if (!ruhig.get(s)) { if (Math.abs(v) > 0.3) return 0; ruhig.set(s, true); } return v; };
const bewegt = p => p.buttons.some(b => wert(b) > 0.5) || [0, 1, 2, 3].some(i => Math.abs(achse(p, i)) > 0.5);

const alle = () => { try { return [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected !== false && p.buttons.length >= 10 && p.axes.length >= 2); } catch (e) { return []; } };
// Liest den Controller, der zuletzt benutzt wurde. true, wenn gerade etwas gedrückt oder bewegt wird
function lesen() {
  const da = alle(); let p = da.find(q => q.index === nummer);
  // ein anderer Controller übernimmt, sobald er benutzt wird und der bisherige ruht
  if (!p || !bewegt(p)) { const q = da.find(q => q !== p && bewegt(q)); if (q) p = q; }
  Z.neu.length = Z.los.length = 0; Z.da = !!p;
  if (!p) { for (let i = 0; i < Z.unten.length; i++) if (Z.unten[i]) { Z.unten[i] = false; Z.los.push(i); } stick(Z.l, 0, 0, 0, 1); stick(Z.r, 0, 0, 0, 1); Z.roh.x = Z.roh.y = 0; return false; }
  if (p.index !== nummer || p.id !== kennung) { nummer = p.index; kennung = p.id; const t = typAus(p.id || ''); if (t !== typ) { typ = t; padTexte(); } }
  for (let i = 0; i < Math.min(17, p.buttons.length); i++) {
    const w = wert(p.buttons[i]), an = w > (Z.unten[i] ? AUS : AN);
    if (an !== !!Z.unten[i]) { Z.unten[i] = an; (an ? Z.neu : Z.los).push(i); }
  }
  Z.roh.x = achse(p, 0); Z.roh.y = achse(p, 1);
  stick(Z.l, Z.roh.x, Z.roh.y, TOT_L, VOLL_L); stick(Z.r, achse(p, 2), achse(p, 3), TOT_R, VOLL_R);
  const los = Z.neu.length > 0 || Math.hypot(Z.roh.x, Z.roh.y) > 0.4 || Z.r.r > 0.35;
  if (los) { PAD.zuletzt = performance.now(); geraetSetzen({ pad: true }); }
  return los;
}

// ---------- Rütteln ----------
// stark = tiefer Motor, fein = heller Motor (0 … 1), ms = Dauer. Nur wenn gerade mit dem Controller gespielt wird
export function ruetteln(stark, fein, ms) {
  if (!PAD.an || !PAD.ruettelt || nummer < 0) return;
  const m = alle().find(p => p.index === nummer)?.vibrationActuator; if (!m?.playEffect) return;
  const f = RUHE.wackeln === 'halb' ? 0.6 : 1;
  try { m.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: stark * f, weakMagnitude: fein * f })?.catch?.(() => {}); } catch (e) { /* dieser Controller kann es nicht */ }
}

// ---------- Schleife außerhalb des Spiels ----------
// Läuft erst, wenn ein Controller da ist. Im Spiel liest PadSpiel selbst am Anfang jedes Bildes (ein Bild weniger Verzögerung)
let menue = null, laeuft = false, vorher = 0;
const spielt = () => document.body.classList.contains('gefangen');
const runde = t => {
  requestAnimationFrame(runde);
  const dt = Math.min(0.1, (t - vorher) / 1000); vorher = t;
  if (spielt()) return;
  lesen(); if (PAD.an) menue?.(Z, dt);
};
const anfangen = () => { if (!laeuft) { laeuft = true; vorher = performance.now(); requestAnimationFrame(runde); } };
export function padMenueSetzen(f) { menue = f; }
const weg = [];
export const beiPadWeg = f => weg.push(f);
addEventListener('gamepadconnected', anfangen);
addEventListener('gamepaddisconnected', e => {
  for (const s of [...ruhig.keys()]) if (s.startsWith(e.gamepad?.index + ':')) ruhig.delete(s);
  if (e.gamepad && e.gamepad.index !== nummer) return;
  nummer = -1; if (PAD.an) { for (const f of weg) f(); geraetSetzen({ pad: false }); }
});
if (alle().length) anfangen();

// ---------- Im Spiel ----------
export class PadSpiel {
  constructor(eingabe, { kampf = false } = {}) { this.e = eingabe; this.aktion = kampf ? AKTION_KAMPF : AKTION; this.d = new Druecker(eingabe); this.halt = {}; this.sperre = new Set(); this.anschlag = 0; this.schauRuhe = 9; this.mitte = 0; this.lief = false; }
  // Spiel beginnt: was noch vom Menü gedrückt ist, zählt erst nach dem Loslassen
  beginnt() { this.sperre = new Set(Z.unten.flatMap((u, i) => u ? [i] : [])); this.schauRuhe = 9; }
  alleLos() { this.halt = {}; this.d.alleLos(); this.mitte = 0; this.anschlag = 0; if (this.lief) { this.lief = false; this.e.achse.x = this.e.achse.y = 0; } }
  schritt() { this.d.schritt(); }

  // je Bild, vor Kamera und Schritten; pause(reiter) hält an
  bild(dt, S, kam, pause) {
    if (!laeuft || !this.e.gefangen) return;
    lesen();
    for (const i of Z.los) { this.sperre.delete(i); const a = this.aktion[i], h = a && this.halt[a]; if (h?.delete(i) && !h.size) this.d.lassen(a); }
    // wechselt die Eingabe zu Finger oder Maus, bleibt der Stick nicht hängen
    if (!PAD.an) { if (this.lief) { this.lief = false; this.e.achse.x = this.e.achse.y = 0; } return; }
    for (const i of Z.neu) {
      if (i === K.MENUE || i === K.ANSICHT) { pause(i === K.ANSICHT ? 'steuerung' : null); return; }
      if (this.sperre.has(i)) continue;
      const a = this.aktion[i];
      if (a) { (this.halt[a] ||= new Set()).add(i); this.d.druck(a, S); }
      else if (i === K.R3) { if (this.aktion === AKTION_KAMPF) this.e.gedrueckt.add('KeyR'); else this.mitte = 0.35; }
      else if (i === K.HOCH) this.e.rad = -1; else if (i === K.RUNTER) this.e.rad = 1;
    }
    // Laufen: stufenlos, voller Ausschlag = Renntempo
    const m = Z.l.r ? 0.22 + 0.78 * Math.pow(Z.l.r, 1.3) : 0;
    this.e.achse.x = Z.l.r ? Z.l.x / Z.l.r * m : 0; this.e.achse.y = Z.l.r ? -Z.l.y / Z.l.r * m : 0; this.lief = true;
    // Umschauen
    const r = Z.r.r;
    if (r > 0) {
      this.schauRuhe = 0; this.mitte = 0;
      this.anschlag = r > 0.93 ? this.anschlag + dt : 0;
      const kurve = (0.4 * r + 0.6 * r * r * r) / r, schub = klemm01((this.anschlag - 0.12) / 0.25) * SCHUB, f = dt * PAD.blick;
      kam.drehen(-Z.r.x * (kurve * GIER + schub) * f, -Z.r.y * kurve * NICK * f * (PAD.umkehren ? -1 : 1));
    } else { this.schauRuhe += dt; this.anschlag = 0; }
    // R3: hinter die Figur
    if (this.mitte > 0) {
      const z = Math.min(1, dt * 14), d = S.blick - Math.PI - kam.gier; this.mitte -= dt;
      kam.drehen(Math.atan2(Math.sin(d), Math.cos(d)) * z, (-0.18 - kam.nick) * z);
    }
    const schaut = this.schauRuhe < 0.5 || this.mitte > 0;
    kam.nachfuehren(dt, S, { an: TOUCH.folgt && !schaut && !this.gelenkt, kraft: 0.75 });
    kam.mitlenken(dt, S, this.e.achse.x, TOUCH.folgt && !schaut && !this.gelenkt);
    // Wer länger nicht schaut und am Boden rennt, bekommt den Blick langsam wieder auf Höhe des Wegs
    if (TOUCH.folgt && this.schauRuhe > 1.2 && S.amBoden && Math.hypot(S.v.x, S.v.z) > 5) kam.drehen(0, (-0.18 - kam.nick) * Math.min(1, dt * 1.1));
  }
}
