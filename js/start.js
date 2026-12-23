// Vaultline, Testgelände (M0). Startet Grafik und Physik, baut das Schachbrett-Gelände, lädt die Testfigur und läuft dann
// im Takt der Anzeige. Bewegungskern aus Ashveil (ohne Kampf): Laufen, Rennen, Sprung, Doppelsprung, Kante, Slide, Luft-Dash.
// Im Hintergrund-Tab hält der Browser die Schleife an; ein langer Aussetzer wird auf 0,1 s begrenzt.
import * as T from 'drei';
import { Nachbild } from './nachbild.js?v=v0.10';
import { Grafik, gewaehlteStufe, stufeMerken } from './grafik.js?v=v0.10';
import { physikStart, Kapsel } from './physik.js?v=v0.10';
import * as TESTGELAENDE from './testgelaende.js?v=v0.10';
import * as HOCHHAUS from './hochhaeuser.js?v=v0.10';
import * as VIERTEL from './viertel.js?v=v0.10';
import { toon } from './stoffe.js?v=v0.10';
import { Sammeln } from './sammeln.js?v=v0.10';
import { Effekte } from './effekte.js?v=v0.10';
import { Eingabe } from './eingabe.js?v=v0.10';
import { Verfolger } from './kamera.js?v=v0.10';
import { Held } from './held.js?v=v0.10';
import { Steuerung } from './steuerung.js?v=v0.10';
import { Pruefstand } from './pruefstand.js?v=v0.10';
import { Regler } from './regler.js?v=v0.10';
import { W } from './werte.js?v=v0.10';
import { Haken } from './haken.js?v=v0.10';
import { GRIFF } from './steuerung.js?v=v0.10';
import { Bewegungston } from './bewegungston.js?v=v0.10';
import { Parkour } from './parkour.js?v=v0.10';
import { einstellungenBauen } from './einstellungen.js?v=v0.10';
import { Anzeige } from './anzeige.js?v=v0.10';
import { RUHE } from './ruhe.js?v=v0.10';
import { musikStart, musikSchwung } from './musik.js?v=v0.10';
import { zurueckHaken, verlassenErlauben } from './browser_tasten.js?v=v0.10';

const Q = new URLSearchParams(location.search);
// Karte: das Stadtviertel Glockenhof (Start), ?karte=hochhaus (Menü „Hochhäuser“) das Hochhaus-Gelände zum Üben,
// ?karte=test (Menü „Testgelände“) das flache Schachbrett-Testgelände
const KARTEN = { viertel: VIERTEL, hochhaus: HOCHHAUS, test: TESTGELAENDE };
const KARTE_NAME = KARTEN[Q.get('karte') || window.__vlKarte] ? (Q.get('karte') || window.__vlKarte) : 'viertel';
const KARTE = KARTEN[KARTE_NAME];
// Fehlt ein Element (alte Seite aus dem Browser-Speicher, neues Skript), läuft das Spiel mit einem stummen Ersatz weiter
const $ = s => document.querySelector(s) || (console.warn('Element fehlt:', s), document.createElement('div'));
const fortschritt = (anteil, text) => { $('#ladeBalken').style.width = Math.round(anteil * 100) + '%'; $('#ladeText').textContent = text; };

// Geht mit WebGPU etwas schief (Treiber, Gerät verloren), einmal mit WebGL 2 neu laden statt eine Fehlertafel zu zeigen.
// Läuft das Spiel schon, ist ein einzelner Skriptfehler kein Grund zum Neuladen. Kommen sehr viele hintereinander, doch die Tafel.
let spielLaeuft = false, fehlerZeiten = [];
function fehler(e, { grafikStoerung = false } = {}) {
  console.error(e);
  if (spielLaeuft && !grafikStoerung) {
    const t = performance.now(); fehlerZeiten = fehlerZeiten.filter(x => t - x < 3000); fehlerZeiten.push(t);
    if (fehlerZeiten.length < 40) return;
  }
  const p = new URLSearchParams(location.search);
  if (!p.has('webgl') && !p.has('ohnerueckfall')) {
    p.set('webgl', '');
    verlassenErlauben();
    location.replace(location.pathname + '?' + p.toString().replace('webgl=', 'webgl') + location.hash);
    return;
  }
  $('#laden').hidden = true; $('#pause').hidden = true;
  $('#fehler').hidden = false;
  $('#fehlerText').textContent = (e && (e.stack || e.message)) || String(e);
}
addEventListener('error', ev => fehler(ev.error || ev.message));
addEventListener('unhandledrejection', ev => fehler(ev.reason));

async function start() {
  const canvas = $('#welt');
  const { stufe, eigen } = gewaehlteStufe();
  fortschritt(0.05, 'Grafik …');
  const grafik = new Grafik();
  await grafik.start(canvas, stufe);
  grafik.beiStoerung = grund => fehler(new Error('Grafik gestört (' + grund + ')'), { grafikStoerung: true });
  fortschritt(0.2, 'Physik …');
  const welt = await physikStart();
  fortschritt(0.35, 'Gelände …');
  try { await document.fonts.load('600 64px Figtree'); } catch (e) { /* Schilder nehmen Ersatzschrift */ }
  const loader = new T.GLTFLoader();
  const { START, START_BLICK } = KARTE;
  const { plattformen = [], parkour = null, anker = [], laufwaende = [], schienen = [], sammel = [], bild: weltBild = null } = KARTE.gelaendeBauen(grafik.szene, welt, { stufe, grafik });
  const NAME = KARTE.NAME || 'Vaultline';
  document.title = 'Vaultline · ' + NAME; canvas.setAttribute('aria-label', NAME);
  grafik.nachbild = new Nachbild(grafik);

  fortschritt(0.45, 'Figur …');
  const held = await new Held().laden(loader, 'mann', { groesse: 0.9 });
  // Figur: Toon-Stoff mit Kantenlicht, eigenes scharfes Schattenlicht über Schicht 2 (grafik.js)
  { const m = toon('figur', { figur: true, leucht: 0.5 }); held.innen.traverse(o => { if (o.isMesh) { o.material = m; o.castShadow = true; o.receiveShadow = true; o.layers.enable(2); } }); }
  grafik.szene.add(held.huelle);

  welt.step();
  const kapsel = new Kapsel(welt, START);
  const steuerung = new Steuerung(kapsel);
  steuerung.laufwaende = laufwaende; steuerung.schienen = schienen;
  steuerung.zurueck(START, START_BLICK + Math.PI);
  const eingabe = new Eingabe(canvas);
  const kam = new Verfolger(grafik.kamera, welt, kapsel.collider);
  const haken = new Haken({ szene: grafik.szene, kamera: grafik.kamera, welt, steuerung, ohne: kapsel.collider, anker });
  const griffBild = new T.Vector3();
  const gleitR = new T.Vector3();
  let wandNeig = 0;
  kam.gier = START_BLICK;
  const pruef = new Pruefstand($('#messwerte'));
  const fx = new Effekte(grafik.szene, { staub: KARTE.STAUB });
  let tempoStossPause = 0, tempoStossWar = 0, zug = 0;
  // Sammelsachen (nur im Viertel) und sicherer Punkt: wer ins Wolkenmeer fällt, steht wieder dort, wo er zuletzt fest stand
  const sammeln = sammel.length ? new Sammeln(grafik.szene, sammel, { karte: KARTE_NAME, anzeige: $('#sammel') }) : null;
  $('#sammel').hidden = !sammeln;
  const sicher = { p: START.clone(), blick: START_BLICK + Math.PI, t: 0 };
  const tiefe = KARTE.TIEFE ?? -30;   // darunter: zurück zum letzten sicheren Punkt (Hochhäuser) bzw. zum Start
  const lauf = parkour ? new Parkour(parkour, $('#parkour')) : null;
  const anzeige = new Anzeige({ steuerung, haken, laufwaende, schienen });
  const bewTon = new Bewegungston();
  const regler = new Regler(k => { if (k === 'breite' || k === 'alles') held.breiteSetzen(W.breite); });

  // Zurück zum Start (T): Parkour-Kontrollpunkt oder Startpunkt
  const zumStart = () => {
    const kp = lauf?.zurueckPunkt();
    if (kp) { steuerung.zurueck(kp.p, kp.blick); kam.gier = kp.blick - Math.PI; }
    else { steuerung.zurueck(START, START_BLICK + Math.PI); kam.gier = START_BLICK; }
    kam.nick = -0.18;
  };

  // Für automatische Prüfungen (nur mit ?ohnefang): Zugriff auf Figur und Steuerung
  if (Q.has('ohnefang')) window.__tg = { steuerung, kapsel, held, kam, haken, fx, welt, plattformen, eingabe, grafik, anzeige, bewTon, regler, zumStart, sammeln, sicher, karte: KARTE_NAME, anker, laufwaende, schienen };

  // Erste Bilder vorab zeichnen, damit die Shader fertig sind, bevor der Spieler klickt
  fortschritt(0.8, 'Shader …');
  welt.step();
  steuerung.nachher();
  held.huelle.position.copy(steuerung.fuss);
  held.huelle.rotation.y = steuerung.blick;
  held.bild(0.016, { tempo: 0, amBoden: true, steigt: false });
  kam.folgen(0.016, steuerung.fuss, true);
  grafik.sonneFolgen(steuerung.fuss);
  weltBild?.(0, grafik.kamera, steuerung.fuss);
  fx.vorwaermen(steuerung.fuss); haken.vorwaermen?.(steuerung.fuss);
  if (grafik.r.compileAsync) { try { await grafik.r.compileAsync(grafik.szene, grafik.kamera); } catch (e) { /* zeichnet dann beim ersten Bild */ } }
  grafik.bild();
  fx.leeren();
  fortschritt(1, 'Fertig');
  spielLaeuft = true;
  if (!Q.has('ohnefang')) musikStart(true);

  // ---------- Pause-Tafel: Weiter, Einstellungen (Grafik, Töne, Blitze, Wackeln), Steuerung, Hauptmenü ----------
  const pause = $('#pause');
  $('#laden').hidden = true;
  pause.hidden = false;
  $('#technik').textContent = `Technik: ${grafik.backend} · three.js r${T.REVISION} · Rapier`;
  let eigeneStufe = eigen, ortDa = false;
  const einst = einstellungenBauen(document.querySelector('#pause [data-einstellungs-zeilen]'), { stufe: () => grafik.stufe, beiStufe: w => { grafik.stufeSetzen(w); stufeMerken(w); eigeneStufe = true; } });
  $('#los').onclick = () => eingabe.fangen();
  // Zurück ins Hauptmenü: Seite ohne ?direkt neu laden (Schalter wie ?webgl bleiben)
  $('#zumMenue').onclick = () => { verlassenErlauben(); const q = new URLSearchParams(location.search); for (const k of ['direkt', 'ohnefang']) q.delete(k); location.search = q.toString().replace(/=(&|$)/g, '$1'); };
  canvas.addEventListener('click', () => { if (!eingabe.gefangen) eingabe.fangen(); });
  pause.addEventListener('click', e => { if (e.target === pause) eingabe.fangen(); });
  eingabe.beiFang = (an, abgelehnt) => {
    if (an) { regler.umschalten(false); if (!ortDa) { ortDa = true; anzeige.ort(NAME, KARTE.UNTER || ''); } } else einst.maus();
    pause.hidden = an || regler.offen;
    if (abgelehnt) document.querySelector('#los em').textContent = 'Noch einmal klicken';
  };
  // Maus-Zurück (browser_tasten.js) wie Esc: Regler zu und weiterspielen, aus der Pause zurück ins Spiel
  zurueckHaken(() => {
    if (regler.offen) { eingabe.fangen(); return true; }
    if (!pause.hidden) { eingabe.fangen(); return true; }
    return false;
  });
  // Regler-Tafel: Tab öffnet sie (Maus wird frei), Tab oder Klick ins Bild spielt weiter
  addEventListener('keydown', e => {
    if (e.code !== 'Tab') return;
    e.preventDefault();
    if (eingabe.gefangen) { regler.umschalten(true); eingabe.loesen(); if (Q.has('ohnefang')) { eingabe.gefangen = false; document.body.classList.remove('gefangen'); } }
    else if (regler.offen) eingabe.fangen();
  });

  // ---------- Schleife ----------
  // Fester Takt: Steuerung und Physik rechnen immer in Schritten von 1/60 s, egal wie viele Bilder der Bildschirm zeigt
  // (gleiche Sprunghöhe und gleiches Tempo bei 30, 60 oder 144 Hz). Die Grafik zeigt Figur und Plattformen zwischen den
  // letzten zwei Schritten, so bleibt es auch bei 144 Hz weich.
  const DT = 1 / 60;
  let vorher = performance.now(), rest = 0, tempo = 0;
  let messStart = 0, messBilder = 0, messDauer = 0;
  let aufT = 0, aufN = 0, aufRuhe = 0;
  const fussAlt = steuerung.fuss.clone(), fussZ = new T.Vector3();
  let figurY = steuerung.fuss.y;
  for (const pl of plattformen) pl.pAlt = pl.p;

  const beiSchritt = (rechts, v) => bewTon.schritt(rechts, v);
  let sturz = null, schwung = 0;
  const STURZ_ZU = 0.22, blende = $('#blende'); let blendeWar = 0;
  const schritt = dt => {
    if (eingabe.gefangen) {
      if (eingabe.neu('KeyT')) zumStart();
      if (eingabe.neu('F3')) pruef.umschalten();
      if (eingabe.neu('KeyB')) anzeige.best = 0;
    }
    for (const pl of plattformen) { pl.pAlt = pl.p; pl.bild(dt); }
    haken.schritt(dt, eingabe, eingabe.gefangen);
    if (haken.ereignis === 'einhaken') { kam.stoss({ sicht: 2.5 }); bewTon.einhaken(Math.max(0.05, Math.min(0.15, steuerung.fuss.distanceTo(steuerung.haken.a) / 260))); }
    if (haken.ereignis === 'loslassen') {
      const v = steuerung.v, v3 = Math.hypot(v.x, steuerung.vy, v.z);
      bewTon.loslassen(v3, steuerung.perfekt);
      // Loslassen mit Schwung: Ring bleibt am Absprungpunkt zurück, Sichtfeld kurz weiter; im guten Moment kräftiger und orange
      if (v3 > 10) { fx.loslassen(steuerung.fuss, { x: v.x, y: steuerung.vy, z: v.z }, steuerung.perfekt); kam.stoss({ sicht: steuerung.perfekt ? 6 : 3.5 }); held.ruck = 0.18; }
    }
    tempo = steuerung.bild(dt, eingabe.gefangen ? eingabe : LEER, kam, plattformen);
    welt.timestep = dt;
    welt.step();
    steuerung.nachher();
    if (steuerung.amBoden && !steuerung.traeger && !steuerung.slide) {
      sicher.t += dt;
      if (sicher.t > 0.35) { sicher.p.copy(steuerung.fuss); sicher.blick = steuerung.blick; }
    } else sicher.t = 0;
    // Sturz ins Wolkenmeer: Wolken schlagen hoch, das Bild taucht kurz ein, dann steht man wieder am sicheren Punkt
    if (steuerung.fuss.y < tiefe && !sturz) { sturz = { t: 0, da: false }; if (KARTE.TIEFE != null) { fx.wolkenbruch(steuerung.fuss, steuerung.v); bewTon.eintauchen(); } }
    if (sturz) {
      sturz.t += dt;
      if (!sturz.da && sturz.t >= STURZ_ZU) {
        sturz.da = true;
        if (KARTE.TIEFE != null) { steuerung.zurueck(sicher.p, sicher.blick); kam.gier = sicher.blick - Math.PI; sicher.t = 0; } else zumStart();
      } else if (sturz.t > STURZ_ZU + 0.4) sturz = null;
    }
    if (sammeln && sammeln.schritt(steuerung.fuss, dt) >= 0) { bewTon.sammeln(sammeln.kette, sammeln.anzahl === sammel.length); fx.gold(sammeln.neuP); kam.stoss({ sicht: 1.5 }); }
    lauf?.bild(dt, steuerung.fuss);
    const E = steuerung.ereignis, vx = steuerung.v;
    if (E === 'sprung') fx.absprung(steuerung.fuss, vx, Math.min(1, Math.hypot(vx.x, vx.z) / 16));
    if (E === 'doppel') fx.doppel(steuerung.fuss);
    if (E === 'wandsprung') fx.wandsprung(steuerung.fuss, { x: steuerung.wandNx || 0, z: steuerung.wandNz || 0 });
    // Landung: ab 4 m/s Staub, ab 11 m/s (gut 3 m) Druckring und Splitter, Kamera sackt kurz ab
    if (E === 'landung' && steuerung.fallTempo > 4) {
      const f = steuerung.fallTempo; fx.landung(steuerung.fuss, vx, Math.min(1, Math.max(0, (f - 6) / 17)));
      if (f > 9) kam.stoss({ delle: 0.04 + 0.16 * Math.min(1, (f - 9) / 15) });
    }
    // Luft-Dash: Windringe bleiben zurück, Sichtfeld kurz weiter, Figur kippt nach vorn
    if (E === 'luftdash') { const v = steuerung.luftDash; fx.dash(steuerung.fuss, { x: v.x, z: v.z }); kam.stoss({ sicht: 6 }); held.ruck = 0.24; bewTon.dash(); }
    // Töne (bewegungston.js)
    bewTon.bild(dt, { tempo: Math.hypot(vx.x, vx.z), vy: steuerung.vy || 0, luft: !steuerung.amBoden && !steuerung.wand && !steuerung.gleiten, slide: !!steuerung.slide || steuerung.rutscht, schiene: !!steuerung.gleiten, seil: !!steuerung.haken, laufen: W.laufen, rennen: W.rennen, an: eingabe.gefangen, glocke: KARTE_NAME === 'viertel' });
    if (E === 'sprung') bewTon.absprung(); else if (E === 'doppel') bewTon.absprung(true); else if (E === 'wandsprung') bewTon.wandtritt(); else if (E === 'gleiten') bewTon.aufsetzen(); else if (E === 'wandlauf') bewTon.schritt(true, 14); else if (E === 'kante') bewTon.hochziehen();
    if (E === 'landung') bewTon.landung(steuerung.fallTempo);
  };

  grafik.r.setAnimationLoop(() => {
    const jetzt = performance.now();
    const dtEcht = Math.max(0.0001, (jetzt - vorher) / 1000);
    vorher = jetzt;
    // Automatische Prüfungen (nur mit ?ohnefang): Spielzeit mitzählen; mit festDt läuft je Aufruf genau ein Bild (für Filme)
    const tg = window.__tg;
    if (tg && tg.festDt) { if (!(tg.schritte > 0)) return; tg.schritte--; }
    const dt = tg && tg.festDt ? tg.festDt : Math.min(dtEcht, 0.1);
    if (tg) tg.zeit = (tg.zeit || 0) + dt;

    if (eingabe.gefangen) { eingabe.rand(dtEcht); kam.maus(eingabe.dx, eingabe.dy, eingabe.rad); }
    // Feste Schritte nachholen; neue Tasten gelten nur im ersten Schritt
    rest += dt;
    let ereignis = null;
    while (rest >= DT - 1e-6) {
      rest -= DT;
      fussAlt.copy(steuerung.fuss);
      schritt(DT);
      if (steuerung.ereignis) ereignis = steuerung.ereignis;
      eingabe.schrittEnde();
      if (tg) tg.takt = (tg.takt || 0) + 1;
    }
    steuerung.ereignis = ereignis;   // was in den Schritten dieses Bildes geschah (für die Figur)
    if (steuerung.versetzt) { steuerung.versetzt = false; fussAlt.copy(steuerung.fuss); figurY = steuerung.fuss.y; }
    const alpha = Math.min(1, Math.max(0, rest / DT));
    const fz = fussZ.lerpVectors(fussAlt, steuerung.fuss, alpha);
    for (const pl of plattformen) pl.netz.position.set(pl.pAlt.x + (pl.p.x - pl.pAlt.x) * alpha, pl.pAlt.y + (pl.p.y - pl.pAlt.y) * alpha, pl.pAlt.z + (pl.p.z - pl.pAlt.z) * alpha);

    // Die Figur folgt den Füßen; auf Stufen gleitet sie weich hoch statt zu springen
    const dy = fz.y - figurY;
    figurY = fz.y;
    if (steuerung.amBoden && !steuerung.traeger && dy > 0 && dy < 0.5 && !steuerung.klettern && steuerung.senke < 0.01) figurY = fz.y - dy * Math.max(0, 1 - dt * 16);
    held.huelle.position.set(fz.x, figurY - steuerung.senke, fz.z);
    const steht = steuerung.amBoden && !steuerung.klettern && steuerung.tempoEcht < 0.3;
    // Spielvideo 16.12.: nur .y zu setzen ließ die Wandlauf-Neigung (rotateZ unten) von Bild zu Bild stehen und aufaddieren;
    // nach einem Wandlauf hing die Figur gekippt bis kopfüber (Körper im Dach, „Figur im Boden“). Jedes Bild ganz neu setzen.
    held.huelle.rotation.set(0, held.blickFuer(dt, steuerung.blick, steht), 0);
    // Wandlauf: Figur läuft (Gang-Clip) und kippt mit dem Kopf von der Wand weg (bis 28°); Gleiten: Rutsch-Haltung auf der Schiene
    const wandZiel = steuerung.wand ? -steuerung.wand.dir * Math.sign(steuerung.wand.w.n.x * steuerung.wand.w.t.z - steuerung.wand.w.n.z * steuerung.wand.w.t.x) * 0.49 : 0;
    wandNeig += (wandZiel - wandNeig) * Math.min(1, dt * 12);
    if (Math.abs(wandNeig) > 0.002) held.huelle.rotateZ(wandNeig);
    held.bild(dt, { tempo: steuerung.gleiten ? 0 : steuerung.tempoEcht, amBoden: steuerung.amBoden || steuerung.rutscht || !!steuerung.wand || !!steuerung.gleiten, rutscht: !!steuerung.rutschBild || !!steuerung.gleiten, steigt: steuerung.vy > 0, ereignis: steuerung.ereignis, fall: steuerung.fallTempo, rueck: steuerung.rueck || 0,
      grund: { welt, ohne: kapsel.collider, fuss: fz }, klettert: !!steuerung.klettern });
    const vh = Math.hypot(steuerung.v.x, steuerung.v.z);
    if (steuerung.gleiten) { const G = steuerung.gleiten; G.s.richtung(G.i, gleitR).multiplyScalar(G.dir); }
    // Tempo-Stoß: einmal beim Überschreiten von 17 und 24 m/s (Windring um die Figur, Sichtfeld kurz weiter), dann 1 s Pause
    tempoStossPause = Math.max(0, tempoStossPause - dt);
    { const stufe = v => v > 24 ? 2 : v > 17 ? 1 : 0;
      if (stufe(vh) > stufe(tempoStossWar) && tempoStossPause <= 0) { fx.dash(fz, { x: steuerung.v.x / vh, z: steuerung.v.z / vh }, 0.9); kam.stoss({ sicht: 3 }); tempoStossPause = 1; }
      tempoStossWar = vh; }
    kam.tempo = Math.hypot(steuerung.v.x, steuerung.v.z); kam.inLuft = !steuerung.amBoden;
    // Am Seil: Seite des Ankers relativ zum Kamerablick (für die Neigung)
    // Wandlauf: Bild neigt sich von der Wand weg (wie beim Seil, andere Richtung)
    kam.wandSeite = steuerung.wand ? -(steuerung.wand.w.n.x * Math.cos(kam.gier) - steuerung.wand.w.n.z * Math.sin(kam.gier)) : null;
    sammeln?.bild(dt, fz, RUHE.wackeln === 'aus');
    if (steuerung.haken) { const a = steuerung.haken.a, dx = a.x - fz.x, dz = a.z - fz.z, l = Math.hypot(dx, dz) || 1; kam.seilSeite = (dx * Math.cos(kam.gier) - dz * Math.sin(kam.gier)) / l; }
    else kam.seilSeite = null;
    kam.folgen(dt, fz);
    // v0.7: Kamera steil nach oben gedreht liegt sie dicht unter der Figur; dann die Figur ausblenden statt das Bild zu füllen
    { const k = grafik.kamera.position, dx = k.x - fz.x, dy = k.y - (fz.y + 0.9), dz = k.z - fz.z;
      held.huelle.visible = dx * dx + dy * dy + dz * dz > 1.3 * 1.3 || !!kam.ego; }
    fx.bild(dt, { held, fuss: fz, v: steuerung.v, vy: steuerung.vy, boden: steuerung.amBoden, slide: !!steuerung.slide, wand: steuerung.wand, gleiten: steuerung.gleiten, gleitR, dash: !!steuerung.luftDash, seil: !!steuerung.haken, kamera: grafik.kamera, an: eingabe.gefangen, beiSchritt });
    // Tempo-Zug am Bildrand (nachbild.js): ab 14 m/s, voll ab 28; am Seil und im Fall zählt das ganze Tempo
    { const v = steuerung.amBoden ? vh : Math.hypot(vh, steuerung.vy), ziel = eingabe.gefangen ? Math.max(0, Math.min(1, (v - 14) / 14)) * Math.min(1, RUHE.wackelF) : 0;
      zug += (ziel - zug) * Math.min(1, dt * 4); }
    griffBild.set(fz.x, figurY - steuerung.senke + GRIFF, fz.z);
    haken.bild(dt, griffBild, innerWidth, innerHeight, eingabe.gefangen);
    anzeige.bild(dt, { gefangen: eingabe.gefangen });
    // Musik folgt dem Schwung: schnell hinauf, langsam wieder hinunter, damit sie nicht bei jedem Stehenbleiben abbricht
    { const v = steuerung.amBoden ? vh : Math.hypot(vh, steuerung.vy * 0.7), ziel = Math.max(0, Math.min(1, (v - 2) / 21)); schwung += (ziel - schwung) * Math.min(1, dt * (ziel > schwung ? 0.9 : 0.16)); musikSchwung(schwung, !eingabe.gefangen); }
    grafik.sonneFolgen(fz);
    weltBild?.(dt, grafik.kamera, fz);
    grafik.nachbild?.bild(zug);
    { const b = sturz ? (sturz.da ? 1 - Math.min(1, (sturz.t - STURZ_ZU) / 0.38) : Math.min(1, sturz.t / STURZ_ZU)) : 0; if (b !== blendeWar) { blendeWar = b; blende.style.opacity = b.toFixed(3); } }
    if (!tg?.ohneBild) grafik.bild();   // Prüfungen ohne Bilder rechnen nur die Bewegung
    pruef.bild(dtEcht, {
      technik: grafik.backend, stufe: grafik.stufe + ((grafik.skala ?? 1) < 0.995 ? ` · Auflösung ${Math.round(grafik.skala * 100)} %` : ''),
      aufrufe: grafik.r.info.render.drawCalls ?? grafik.r.info.render.calls ?? 0,
      dreiecke: grafik.r.info.render.triangles ?? 0,
      tempo, amBoden: steuerung.amBoden, sprung: steuerung.letzterSprung, hoehe: steuerung.fuss.y,
    });
    eingabe.bildEnde();

    // Auflösung nachführen: alle 2 s die mittlere Bildrate prüfen (nur im Spiel)
    if (eingabe.gefangen && dtEcht < 0.25) {
      aufT += dtEcht; aufN++; aufRuhe -= dtEcht;
      if (aufT >= 2) {
        const fps = aufN / aufT, s = grafik.skala ?? 1;
        if (fps < 40 && s > 0.55) { grafik.aufloesung(s - (fps < 28 ? 0.15 : 0.08)); aufRuhe = 4; }
        else if (fps > 57 && s < 1 && aufRuhe <= 0) grafik.aufloesung(s + 0.05);
        aufT = 0; aufN = 0;
      }
    }
    // Grafikstufe automatisch: in den ersten Sekunden messen, bei zu wenig Bildern auf "leicht"
    if (!eigeneStufe && eingabe.gefangen) {
      if (!messStart) messStart = jetzt;
      else if (jetzt - messStart > 1500) {
        messBilder++; messDauer += dtEcht;
        if (messDauer > 3) {
          const fps = messBilder / messDauer;
          if (fps < 42 && grafik.stufe !== 'leicht') { grafik.stufeSetzen('leicht'); einst.grafik(); }
          eigeneStufe = true;
        }
      }
    }
  });
}

const LEER = { taste: () => false, neu: () => false, los: () => false };

start().catch(fehler);
