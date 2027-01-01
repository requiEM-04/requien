// REQUIEN: startet Grafik und Physik, baut die Welt (wald.js, stadt.js oder naht.js), lädt Figur und Riesen und läuft dann in einer Schleife mit festem Takt.
import * as T from 'drei';
import { Nachbild } from './nachbild.js?v=r0.7';
import { Grafik, gewaehlteStufe, stufeMerken } from './grafik.js?v=r0.7';
import { physikStart, Kapsel } from './physik.js?v=r0.7';
import { NAMEN, STATIONEN } from './namen.js?v=r0.7';
import { ETAPPEN, ersteEtappe } from './etappen.js?v=r0.7';
import { stimmungSetzen } from './farben.js?v=r0.7';
import { toon } from './stoffe.js?v=r0.7';
import { Effekte } from './effekte.js?v=r0.7';
import { Eingabe } from './eingabe.js?v=r0.7';
import { Verfolger } from './kamera.js?v=r0.7';
import { Figur } from './figur.js?v=r0.7';
import { Steuerung } from './steuerung.js?v=r0.7';
import { Pruefstand } from './pruefstand.js?v=r0.7';
import { Regler } from './regler.js?v=r0.7';
import { W } from './werte.js?v=r0.7';
import { GRIFF } from './steuerung.js?v=r0.7';
import { Bewegungston } from './bewegungston.js?v=r0.7';
import { einstellungenBauen } from './einstellungen.js?v=r0.7';
import { Anzeige } from './anzeige.js?v=r0.7';
import { RUHE } from './ruhe.js?v=r0.7';
import { musikStart, musikSchwung } from './musik.js?v=r0.7';
import { Bildtakt } from './bildtakt.js?v=r0.7';
import { SICHT, HANDY, HILFE, art, beiWechsel } from './geraet.js?v=r0.7';
import { PadSpiel, ruetteln, beiPadWeg } from './pad.js?v=r0.7';
import { padPause } from './padmenue.js?v=r0.7';
import { wachHalten } from './wach.js?v=r0.7';
import { zurueckHaken, verlassenErlauben } from './browser_tasten.js?v=r0.7';

const Q = new URLSearchParams(location.search);
// Fehlt ein Element (alte Seite aus dem Browser-Speicher, neues Skript), läuft das Spiel mit einem stummen Ersatz weiter
const $ = s => document.querySelector(s) || (console.warn('Element fehlt:', s), document.createElement('div'));
const fortschritt = (anteil, text) => { $('#ladeBalken').style.width = Math.round(anteil * 100) + '%'; $('#ladeText').textContent = text; };

// Geht mit WebGPU etwas schief (Treiber, Gerät verloren), einmal mit WebGL 2 neu laden statt eine Fehlertafel zu zeigen.
// Läuft das Spiel schon, ist ein einzelner Skriptfehler kein Grund zum Neuladen. Kommen sehr viele hintereinander, doch die Tafel.
const MARKE = 'requien.startet';
let fertigGestartet = null;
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
  // Je Etappe eine Welt: der Wald (wald.js), die Stadt (stadt.js) oder die Naht (naht.js). Geladen wird nur, was gebraucht wird; ihr Himmel gilt, bevor Stoffe entstehen
  const KARTE = await { wald: () => import('./wald.js?v=r0.7'), stadt: () => import('./stadt.js?v=r0.7'), naht: () => import('./naht.js?v=r0.7'), aeterna: () => import('./aeterna.js?v=r0.7') }[ETAPPEN[ersteEtappe()].welt]();
  stimmungSetzen(KARTE.STIMMUNG);
  let { stufe, eigen } = gewaehlteStufe();
  // Handy: hat Safari die Seite beim letzten Mal beendet (zu wenig Speicher), bleibt die Marke stehen und es startet auf „leicht“
  if (HANDY) try {
    if (localStorage.getItem(MARKE)) stufe = 'leicht';
    localStorage.setItem(MARKE, '1');
    const weg = () => { try { localStorage.removeItem(MARKE); } catch (e) { /* ohne Speicher */ } };
    addEventListener('pagehide', weg); fertigGestartet = () => setTimeout(weg, 15000);
  } catch (e) { /* ohne Speicher */ }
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
  const { plattformen = [], anker = [], laufwaende = [], schienen = [], bild: weltBild = null, staemme = [], ...ort } = KARTE.gelaendeBauen(grafik.szene, welt, { stufe, grafik });
  canvas.setAttribute('aria-label', KARTE.NAME);
  grafik.nachbild = new Nachbild(grafik);

  fortschritt(0.45, 'Figur …');
  // Toon-Stoff mit Kantenlicht je Rolle, eigenes scharfes Schattenlicht über Schicht 2 (grafik.js); den Umriss zieht nachbild.js
  const held = await new Figur().laden(loader, { groesse: 0.9, umriss: null, stoff: rolle => toon(rolle, { figur: true, ton: true }) });
  held.innen.traverse(o => { if (o.isMesh) o.layers.enable(2); });
  grafik.szene.add(held.huelle);

  welt.step();
  const kapsel = new Kapsel(welt, START);
  const steuerung = new Steuerung(kapsel);
  steuerung.laufwaende = laufwaende; steuerung.schienen = schienen;
  steuerung.zurueck(START, START_BLICK + Math.PI);
  const eingabe = new Eingabe(canvas);
  const touch = new KARTE.Finger(eingabe), pad = new PadSpiel(eingabe, { kampf: true });
  const kam = new Verfolger(grafik.kamera, welt, kapsel.collider);
  const haken = new KARTE.Seile({ szene: grafik.szene, kamera: grafik.kamera, welt, steuerung, ohne: kapsel.collider, anker });
  const griffBild = new T.Vector3();
  const gleitR = new T.Vector3();
  kam.gier = START_BLICK;
  const pruef = new Pruefstand($('#messwerte'));
  const fx = new Effekte(grafik.szene);
  const tiefe = -30;   // darunter (nie erreichbar, der Boden ist überall): zurück zum Start
  const anzeige = new Anzeige({ steuerung, haken, laufwaende, schienen });
  const bewTon = new Bewegungston();
  const kampf = await new KARTE.Kampf({ szene: grafik.szene, welt, grafik, steuerung, haken, held, kam, fx, bewTon, eingabe, touch, pad, start: START, blick: START_BLICK, staemme, ort }).laden(loader);
  document.body.classList.add('kampf');
  const regler = new Regler(k => { if (k === 'breite' || k === 'alles') held.breiteSetzen(W.breite); });

  // Zurück zum letzten Haltepunkt (T)
  const zumStart = () => kampf.neu();

  // Für automatische Prüfungen (nur mit ?ohnefang): Zugriff auf Figur und Steuerung
  if (Q.has('ohnefang')) window.__tg = { kampf, steuerung, kapsel, held, kam, haken, fx, welt, plattformen, eingabe, grafik, anzeige, touch, pad, bewTon, regler, zumStart, weltBild };

  // Erste Bilder vorab zeichnen, damit die Shader fertig sind, bevor der Spieler klickt
  fortschritt(0.8, 'Shader …');
  welt.step();
  steuerung.nachher();
  held.huelle.position.copy(steuerung.fuss);
  held.huelle.rotation.y = steuerung.blick;
  held.bild(0.016, { tempo: 0, amBoden: true, steigt: false });
  kam.folgen(0.016, steuerung.fuss, true);
  grafik.lichtFolgen(steuerung.fuss);
  weltBild?.(0, grafik.kamera, steuerung.fuss);
  fx.vorwaermen(steuerung.fuss);
  await grafik.vorwaermen(a => fortschritt(0.8 + 0.19 * a, 'Shader …'));
  fx.leeren();
  fortschritt(1, 'Fertig');
  spielLaeuft = true; fertigGestartet?.();
  if (!Q.has('ohnefang')) musikStart(true);

  // ---------- Pause-Tafel: Weiter, Einstellungen (Grafik, Töne, Blitze, Wackeln), Steuerung, Hauptmenü ----------
  const pause = $('#pause');
  const amEnde = () => document.body.classList.contains('kampf-ende');   // Schlusstafel (kampfanzeige.js) hat eigene Knöpfe
  const auftrag = () => { const [a, b] = STATIONEN[kampf.etappe]; $('#pauseTitel').textContent = a; $('#pauseUnter').textContent = b; };
  auftrag();
  $('#laden').hidden = true;
  pause.hidden = false;
  $('#technik').textContent = `Technik: ${grafik.backend} · three.js r${T.REVISION} · Rapier`;
  let eigeneStufe = eigen;
  const einst = einstellungenBauen(document.querySelector('#pause [data-einstellungs-zeilen]'), { stufe: () => grafik.stufe, beiStufe: w => { grafik.stufeSetzen(w); stufeMerken(w); eigeneStufe = true; } });
  $('#los').onclick = () => eingabe.fangen();
  // Zurück ins Hauptmenü: Seite ohne ?direkt neu laden (Schalter wie ?webgl bleiben)
  $('#zumMenue').onclick = () => { verlassenErlauben(); const q = new URLSearchParams(location.search); for (const k of ['direkt', 'ohnefang', 'etappe']) q.delete(k); location.search = q.toString().replace(/=(&|$)/g, '$1'); };
  // Nur mit Fingern und Controller sichtbar: zurück zum Start (auf der Tastatur T)
  $('#zumStart').onclick = () => { zumStart(); eingabe.fangen(); };
  canvas.addEventListener('click', () => { if (!eingabe.gefangen && !amEnde()) eingabe.fangen(); });
  pause.addEventListener('click', e => { if (e.target === pause) eingabe.fangen(); });
  let padReiter = null;
  const padHaelt = reiter => { padReiter = reiter; eingabe.loesen(); };
  // Eingabe wechselt mitten im Spiel: was die andere noch hält, loslassen. Controller aus oder leer hält an
  beiWechsel(a => { if (a !== 'touch') touch.alleLos(); if (a !== 'pad') pad.alleLos(); if (eingabe.gefangen) wachHalten(a !== 'maus'); });
  beiPadWeg(() => { if (eingabe.gefangen) eingabe.loesen(); });
  padPause();
  eingabe.beiFang = (an, abgelehnt) => {
    if (an) { regler.umschalten(false); } else einst.maus();
    if (!an) { touch.alleLos(); pad.alleLos(); } else { pad.beginnt(); bewTon.vorbereiten(); $('#padWeg').hidden = true; $('#pauseArt').textContent = 'Pause'; $('#los em').textContent = 'Weiter'; }
    wachHalten(an && art() !== 'maus');
    pause.hidden = an || regler.offen || amEnde(); auftrag();
    if (!an && !regler.offen && !amEnde()) { padPause(padReiter); padReiter = null; }
    if (abgelehnt) document.querySelector('#los em').textContent = 'Noch einmal klicken';
  };
  // Mit Fingern oder Controller: App gewechselt, Bildschirm aus oder hochkant gedreht hält an
  const anhalten = () => { if (eingabe.weich) eingabe.loesen(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') anhalten(); });
  matchMedia('(orientation: portrait) and (max-width: 600px)').addEventListener('change', e => { if (e.matches) anhalten(); });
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
  let pauseBild = 0;
  const takt = new Bildtakt({ handy: HANDY });
  const fussAlt = steuerung.fuss.clone(), fussZ = new T.Vector3();
  let figurY = steuerung.fuss.y;
  for (const pl of plattformen) pl.pAlt = pl.p;

  const beiSchritt = (rechts, v) => bewTon.schritt(rechts, v);
  let kopfWeg = false, schwung = 0, zug = 0;   // Musik und Tempo-Zug am Bildrand folgen dem Tempo weich
  const schritt = dt => {
    touch.schritt(); pad.schritt();
    if (eingabe.gefangen) {
      if (eingabe.neu('KeyT')) zumStart();
      if (eingabe.neu('F3')) pruef.umschalten();
      if (eingabe.neu('KeyB')) anzeige.best = 0;
    }
    for (const pl of plattformen) { pl.pAlt = pl.p; pl.bild(dt); }
    kampf.vor(dt);
    haken.schritt(dt, eingabe, eingabe.gefangen);
    if (haken.ereignis === 'einhaken') { if (haken.erstes) { ruetteln(0.35, 0.7, 70); kam.stoss({ sicht: 1.5 }); } else ruetteln(0.12, 0.35, 45); bewTon.einhaken(Math.max(0.05, Math.min(0.15, steuerung.fuss.distanceTo(steuerung.haken.a) / 260))); }
    if (haken.ereignis === 'loslassen') {
      const v = steuerung.v, v3 = Math.hypot(v.x, steuerung.vy, v.z);
      bewTon.loslassen(v3, steuerung.perfekt); if (steuerung.perfekt) ruetteln(0.5, 0.8, 130);
      // Loslassen mit Schwung: Ring bleibt am Absprungpunkt zurück, Sichtfeld kurz weiter; im guten Moment kräftiger und orange
      if (v3 > 10) { fx.loslassen(steuerung.fuss, { x: v.x, y: steuerung.vy, z: v.z }, steuerung.perfekt); kam.stoss({ sicht: steuerung.perfekt ? 4 : 2 }); held.ruck = 0.18; }
    }
    steuerung.kantenHilfe = HILFE.kante;
    tempo = steuerung.bild(dt, eingabe.gefangen ? eingabe : LEER, kam, plattformen);
    welt.timestep = dt;
    welt.step();
    steuerung.nachher(); kampf.nach(dt);
    if (steuerung.fuss.y < tiefe) zumStart();
    const E = steuerung.ereignis, vx = steuerung.v;
    if (E === 'sprung') fx.absprung(steuerung.fuss, vx, Math.min(1, Math.hypot(vx.x, vx.z) / 16));
    if (E === 'doppel') fx.doppel(steuerung.fuss);
    if (E === 'wandsprung') fx.wandsprung(steuerung.fuss, { x: steuerung.wandNx || 0, z: steuerung.wandNz || 0 });
    // Landung: ab 4 m/s Staub, ab 11 m/s (gut 3 m) Druckring und Splitter, Kamera sackt kurz ab
    if (E === 'landung' && steuerung.fallTempo > 4) {
      const f = steuerung.fallTempo; fx.landung(steuerung.fuss, vx, Math.min(1, Math.max(0, (f - 6) / 17)));
      if (f > 9) kam.stoss({ delle: 0.04 + 0.16 * Math.min(1, (f - 9) / 15) });
      if (f > 7) ruetteln(Math.min(1, 0.25 + (f - 7) / 20), 0.15, 60 + Math.min(120, f * 4));
    }
    // Luft-Dash: Windringe bleiben zurück, Sichtfeld kurz weiter, Figur kippt nach vorn
    if (E === 'luftdash') { const v = steuerung.luftDash; fx.dash(steuerung.fuss, { x: v.x, z: v.z }); kam.stoss({ sicht: 6 }); held.ruck = 0.24; bewTon.dash(); ruetteln(0.55, 0.35, 110); }
    // Töne (bewegungston.js)
    bewTon.bild(dt, { tempo: Math.hypot(vx.x, vx.z), vy: steuerung.vy || 0, luft: !steuerung.amBoden && !steuerung.wand && !steuerung.gleiten, slide: !!steuerung.slide || steuerung.rutscht, schiene: !!steuerung.gleiten, seil: !!steuerung.haken, laufen: W.laufen, rennen: W.rennen, an: eingabe.gefangen });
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

    touch.bild(dt, steuerung, kam, haken);
    pad.bild(dt, steuerung, kam, padHaelt);
    haken.hilfe = art() !== 'maus';   // Zielen mit Daumen oder Stick ist gröber
    if (eingabe.gefangen) { eingabe.rand(dtEcht); kam.maus(eingabe.dx, eingabe.dy, eingabe.rad); }
    // Feste Schritte nachholen; neue Tasten gelten nur im ersten Schritt
    const dtSpiel = dt * kampf.zeit(dt);   // Zeitlupe bei Treffern
    rest += dtSpiel;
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
    if (steuerung.versetzt) { steuerung.versetzt = false; fussAlt.copy(steuerung.fuss); figurY = steuerung.fuss.y; held.zuruecksetzen(); }
    const alpha = Math.min(1, Math.max(0, rest / DT));
    const fz = fussZ.lerpVectors(fussAlt, steuerung.fuss, alpha);
    for (const pl of plattformen) pl.netz.position.set(pl.pAlt.x + (pl.p.x - pl.pAlt.x) * alpha, pl.pAlt.y + (pl.p.y - pl.pAlt.y) * alpha, pl.pAlt.z + (pl.p.z - pl.pAlt.z) * alpha);

    // Die Figur folgt den Füßen; auf Stufen gleitet sie weich hoch statt zu springen
    const dy = fz.y - figurY;
    figurY = fz.y;
    if (steuerung.amBoden && !steuerung.traeger && dy > 0 && dy < 0.5 && !steuerung.klettern && steuerung.senke < 0.01) figurY = fz.y - dy * Math.max(0, 1 - dt * 16);
    held.huelle.position.set(fz.x, figurY - steuerung.senke, fz.z);
    const steht = steuerung.amBoden && !steuerung.klettern && steuerung.tempoEcht < 0.3;
    // jedes Bild ganz neu setzen, nie aufaddieren (sonst steht die Figur irgendwann schief); Neigungen stecken in der Bewegung (figur.js)
    held.huelle.rotation.set(0, held.blickFuer(dt, steuerung.blick, steht), 0);
    const wl = steuerung.wand, wandSeite = wl ? (wl.dir * Math.sign(wl.w.n.x * wl.w.t.z - wl.w.n.z * wl.w.t.x) > 0 ? 'R' : 'L') : null;
    held.bild(dtSpiel, {
      tempo: steuerung.gleiten ? steuerung.gleiten.tempo : steuerung.tempoEcht, vy: steuerung.vy || 0,
      amBoden: steuerung.amBoden || steuerung.rutscht, ereignis: steuerung.ereignis, fall: steuerung.fallTempo, rueck: steuerung.rueck || 0,
      rutscht: !!steuerung.rutschBild, wand: wandSeite, wandNormale: { x: steuerung.wandNx || 0, z: steuerung.wandNz || 0 },
      gleiten: !!steuerung.gleiten, haken: steuerung.haken ? steuerung.haken.a : null, griff: GRIFF, perfekt: steuerung.perfekt,
      klettert: steuerung.klettern || false, grund: { welt, ohne: kapsel.collider, fuss: fz },
      schau: { gier: kam.gier + Math.PI - steuerung.blick, nick: -kam.nick * 0.6 },
    });
    kampf.bild(dtSpiel, dt, fz);
    const vh = Math.hypot(steuerung.v.x, steuerung.v.z);
    if (steuerung.gleiten) { const G = steuerung.gleiten; G.s.richtung(G.i, gleitR).multiplyScalar(G.dir); }
    kam.tempo = Math.hypot(steuerung.v.x, steuerung.v.z); kam.inLuft = !steuerung.amBoden;
    // Am Seil: Seite des Ankers relativ zum Kamerablick (für die Neigung)
    // Wandlauf: Bild neigt sich von der Wand weg (wie beim Seil, andere Richtung)
    kam.wandSeite = steuerung.wand ? -(steuerung.wand.w.n.x * Math.cos(kam.gier) - steuerung.wand.w.n.z * Math.sin(kam.gier)) : null;
    if (steuerung.haken) { const a = steuerung.haken.a, dx = a.x - fz.x, dz = a.z - fz.z, l = Math.hypot(dx, dz) || 1; kam.seilSeite = (dx * Math.cos(kam.gier) - dz * Math.sin(kam.gier)) / l; }
    else kam.seilSeite = null;
    // Ich-Sicht (Einstellung „Sicht“): Kamera an den Augen, Kopf und Schal ausgeblendet; in Szenen und im Griff bleibt der Blick von außen
    { const ich = SICHT.ich && !kampf.regie && !kampf.griffT; kam.ego = ich ? 1 : 0; if (ich || kam.egoIst > 0) held.auge(kam.auge); const zu = ich && kam.egoIst > 0.55; if (zu !== kopfWeg) { kopfWeg = zu; if (held.ego) held.ego(zu); else held.kopfZeigen(!zu); } }
    kam.folgen(dt, fz);
    // v0.7: Kamera steil nach oben gedreht liegt sie dicht unter der Figur; dann die Figur ausblenden statt das Bild zu füllen
    { const k = grafik.kamera.position, dx = k.x - fz.x, dy = k.y - (fz.y + 0.9), dz = k.z - fz.z;
      held.huelle.visible = (dx * dx + dy * dy + dz * dz > 1.3 * 1.3 || !!kam.ego) && !kampf.heldAus; }
    fx.bild(dt, { held, fuss: fz, v: steuerung.v, vy: steuerung.vy, boden: steuerung.amBoden, slide: !!steuerung.slide, wand: steuerung.wand, gleiten: steuerung.gleiten, gleitR, dash: !!steuerung.luftDash, seil: !!steuerung.haken, kamera: grafik.kamera, an: eingabe.gefangen, beiSchritt });
    // Tempo-Zug am Bildrand (nachbild.js): ab 14 m/s, voll ab 28; am Seil und im Fall zählt das ganze Tempo
    { const v = steuerung.amBoden ? vh : Math.hypot(vh, steuerung.vy), ziel = eingabe.gefangen ? Math.max(0, Math.min(1, (v - 14) / 14)) * Math.min(1, RUHE.wackelF) : 0;
      zug += (ziel - zug) * Math.min(1, dt * 4); }
    held.griffPunkt(griffBild);   // das Seil läuft durch die Hand
    haken.bild(dt, griffBild, grafik.breite, grafik.hoehe, eingabe.gefangen);
    anzeige.bild(dt);
    // Musik folgt dem Schwung: schnell hinauf, langsam wieder hinunter, damit sie nicht bei jedem Stehenbleiben abbricht
    { const v = steuerung.amBoden ? vh : Math.hypot(vh, steuerung.vy * 0.7), ziel = Math.max(0, Math.min(1, (v - 2) / 21)); schwung += (ziel - schwung) * Math.min(1, dt * (ziel > schwung ? 0.9 : 0.16)); const P = kampf.phase, still = ['auftritt', 'tod', 'verloren'].includes(P); musikSchwung(P === 'kampf' ? 0.42 + 0.33 * kampf.G.wut + 0.25 * schwung : still ? 0 : schwung, !eingabe.gefangen && !kampf.immer, P === 'kampf' ? 'kampf' : still ? 'warten' : kampf.ort.musik); }
    grafik.lichtFolgen(fz);
    weltBild?.(dt, grafik.kamera, fz);
    grafik.nachbild?.bild(zug);
    // Handy in der Pause: nur jedes vierte Bild, spart Akku
    const ruht = HANDY && !tg && !eingabe.gefangen && pauseBild++ % 4;
    if (!tg?.ohneBild && !ruht) grafik.bild();   // Prüfungen ohne Bilder rechnen nur die Bewegung
    pruef.bild(dtEcht, {
      technik: grafik.backend, stufe: grafik.stufe + ((grafik.skala ?? 1) < 0.995 ? ` · Auflösung ${Math.round(grafik.skala * 100)} %` : ''),
      aufrufe: grafik.r.info.render.drawCalls ?? grafik.r.info.render.calls ?? 0,
      dreiecke: grafik.r.info.render.triangles ?? 0,
      tempo, amBoden: steuerung.amBoden, sprung: steuerung.letzterSprung, hoehe: steuerung.fuss.y,
    });
    eingabe.bildEnde();

    // Auflösung und Grafikstufe nachführen (bildtakt.js)
    const neu = takt.bild(dtEcht, { spielt: eingabe.gefangen, steht: steuerung.amBoden && vh < 0.5, skala: grafik.skala ?? 1, stufeFrei: !eigeneStufe && grafik.stufe !== 'leicht' });
    if (neu?.leicht) { grafik.stufeSetzen('leicht'); einst.grafik(); } else if (neu) grafik.aufloesung(neu.skala);
  });
}

const LEER = { taste: () => false, neu: () => false, los: () => false };

start().catch(fehler);
