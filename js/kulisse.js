// Kulisse für Hauptmenü und Ladebildschirm: „Turm-Stadt bei Nacht“ als gezeichnete 2D-Szene (Canvas, ohne drei.js,
// damit sie sofort steht, während das Spiel im Hintergrund lädt). Farben nur aus farben.js.
// Schichten (von hinten): Himmel mit Sternen → Mond → ferne Türme → mittlere Türme mit Ankern → Schwinger am Seil →
// nahe Türme mit Laufwand und Schiene → Wolkenmeer → Wind-Streifen. Die Türme werden einmal je Größe vorgezeichnet,
// je Bild nur verschoben (Maus-Parallaxe). Ruhig (prefers-reduced-motion): ein stehendes Bild.
import { PALETTE, FARBEN, rgba } from './farben.js?v=v0.10';

const P = PALETTE;
const RAND = 48;   // Zugabe links/rechts je Schicht (CSS-px) für die Parallaxe

// Fester Zufall: jede Seite zeigt dieselbe Stadt
function zufall(saat) {
  let s = saat >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const mix = (a, b, t) => {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const k = (s) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return '#' + ((1 << 24) | (k(16) << 16) | (k(8) << 8) | k(0)).toString(16).slice(1);
};
const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

// ---------- Turm ----------
// Eckiger, leicht verjüngter Turm mit Absätzen, Mondseite rechts heller (3 harte Stufen), Fensterreihen, Dach.
// t: { x (Mitte), fuss (y unten), w, h, stufen, dach, fenster, licht, mitte, schatten, dachFarben, gerust }
function turm(g, t, r, ebene) {
  const teile = [];
  let w = t.w, y = t.fuss, rest = t.h;
  const n = t.stufen;
  for (let i = 0; i < n; i++) {
    const h = i === n - 1 ? rest : rest * (0.45 + r() * 0.2);
    teile.push({ x: t.x - w / 2, y: y - h, w, h });
    y -= h; rest -= h; w *= 0.72 + r() * 0.12;
  }
  for (const s of teile) {
    const f = Math.max(2, s.w * 0.06);   // Fase an den oberen Ecken (keine Klötze ohne Fase)
    const verj = s.w * 0.04;
    g.beginPath();
    g.moveTo(s.x, s.y + s.h + 2); g.lineTo(s.x + verj, s.y + f); g.lineTo(s.x + verj + f, s.y);
    g.lineTo(s.x + s.w - verj - f, s.y); g.lineTo(s.x + s.w - verj, s.y + f); g.lineTo(s.x + s.w, s.y + s.h + 2); g.closePath();
    g.fillStyle = t.mitte; g.fill();
    // Mondseite rechts (Licht), Schattenkante links
    g.save(); g.clip();
    g.fillStyle = t.licht; g.fillRect(s.x + s.w * 0.68, s.y, s.w * 0.4, s.h + 2);
    g.fillStyle = t.schatten; g.fillRect(s.x, s.y, s.w * 0.12, s.h + 2);
    // Gesims-Band unter dem Absatz
    g.fillStyle = t.schatten; g.fillRect(s.x, s.y + f + 1, s.w, Math.max(1.5, s.w * 0.035));
    // Fenster: jedes dritte etwa an, warm; aus = tiefes Blauviolett
    if (t.fenster) {
      const fw = t.fenster, fh = fw * 1.6, sp = fw * 2.3, zs = fh * 2.2;
      for (let yy = s.y + f + fh * 1.8; yy < s.y + s.h - fh; yy += zs) {
        for (let xx = s.x + s.w * 0.16; xx < s.x + s.w * 0.86 - fw; xx += sp) {
          const an = r() < t.lichtAnteil;
          if (!an && ebene === 'fern') continue;
          g.fillStyle = an ? (r() < 0.6 ? P.fensterAn[0] : P.fensterAn[1]) : P.fensterAus;
          g.fillRect(Math.round(xx), Math.round(yy), Math.ceil(fw), Math.ceil(fh));
        }
      }
    }
    g.restore();
  }
  const oben = teile[teile.length - 1];
  const mx = oben.x + oben.w / 2;
  // Dach: Spitze, Stufen-Dach oder flach mit Gerüst
  if (t.dach === 'spitze') {
    const dh = oben.w * (0.9 + r() * 0.6);
    g.beginPath(); g.moveTo(oben.x + oben.w * 0.02, oben.y + 1); g.lineTo(mx, oben.y - dh); g.lineTo(oben.x + oben.w * 0.98, oben.y + 1); g.closePath();
    g.fillStyle = t.dachFarben[1]; g.fill();
    g.beginPath(); g.moveTo(mx, oben.y - dh); g.lineTo(oben.x + oben.w * 0.98, oben.y + 1); g.lineTo(mx + oben.w * 0.12, oben.y + 1); g.closePath();
    g.fillStyle = t.dachFarben[0]; g.fill();
    g.fillStyle = t.schatten; g.fillRect(mx - 0.6, oben.y - dh - oben.w * 0.25, 1.2, oben.w * 0.25);
    oben.spitze = oben.y - dh;
  } else if (t.dach === 'stufe') {
    const dw = oben.w * 0.5, dh = oben.w * 0.32;
    g.fillStyle = t.dachFarben[1]; g.fillRect(mx - dw / 2, oben.y - dh, dw, dh + 1);
    g.fillStyle = t.dachFarben[0]; g.fillRect(mx + dw * 0.12, oben.y - dh, dw * 0.38, dh + 1);
    oben.spitze = oben.y - dh;
  } else {
    oben.spitze = oben.y;
  }
  // Patina-Gerüst an der Seite (Metall, gekreuzte Streben)
  if (t.gerust) {
    const s = teile[0], gx = s.x + s.w - 1, gw = Math.max(4, s.w * 0.18), top = s.y + s.h * 0.15;
    g.strokeStyle = t.gerust; g.lineWidth = Math.max(1, gw * 0.12);
    g.beginPath();
    g.moveTo(gx + gw, top); g.lineTo(gx + gw, s.y + s.h);
    for (let yy = top; yy < s.y + s.h - gw; yy += gw) { g.moveTo(gx, yy); g.lineTo(gx + gw, yy); g.moveTo(gx, yy); g.lineTo(gx + gw, yy + gw); }
    g.stroke();
  }
  return { oben, teile };
}

// Dunst von unten nach oben über eine Schicht legen (nur auf schon Gezeichnetes): Höhe = Klarheit
function dunst(g, w, h, von, farbe, staerke) {
  g.save(); g.globalCompositeOperation = 'source-atop';
  const v = g.createLinearGradient(0, von, 0, h);
  v.addColorStop(0, rgba(farbe, 0)); v.addColorStop(1, rgba(farbe, staerke));
  g.fillStyle = v; g.fillRect(0, 0, w, h);
  g.restore();
}

// ---------- Szene bauen ----------
function bauen(W, H, dpr) {
  const r = zufall(1574);
  const breit = W + RAND * 2;
  const horizont = H * 0.70;
  const skala = Math.min(1.25, Math.max(0.55, Math.min(W / 1500, H / 900)));
  const hoch = W / H < 0.85;

  const neu = () => { const c = leinwand(breit * dpr, H * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); return [c, g]; };

  // Himmel
  const [himmel, hg] = neu();
  const v = hg.createLinearGradient(0, 0, 0, horizont);
  v.addColorStop(0, P.himmel[0]); v.addColorStop(0.55, P.himmel[1]); v.addColorStop(1, P.himmel[2]);
  hg.fillStyle = v; hg.fillRect(0, 0, breit, H);
  const u = hg.createLinearGradient(0, horizont, 0, H);
  u.addColorStop(0, P.himmel[2]); u.addColorStop(1, P.tiefe[2]);
  hg.fillStyle = u; hg.fillRect(0, horizont, breit, H - horizont);

  const sterne = [];
  const nSterne = Math.round(breit * horizont / 5200);
  for (let i = 0; i < nSterne; i++) {
    const y = Math.pow(r(), 1.6) * horizont * 0.95;
    sterne.push({ x: r() * breit, y, g: r() < 0.08 ? 2 : (r() < 0.35 ? 1.4 : 0.9), a: 0.35 + r() * 0.6, p: r() * 6.28, f: 0.6 + r() * 2.2, funkeln: r() < 0.25 });
  }

  // Mond: oben rechts (hochkant mittig rechts)
  const mond = { x: W * (hoch ? 0.74 : 0.80) + RAND, y: H * (hoch ? 0.17 : 0.2), r: Math.max(26, Math.min(W, H) * 0.06) };

  // Türme je Ebene
  const schichten = [];
  const ebene = (name, tiefe, anzahl, hMin, hMax, wMin, wMax, farben, opt = {}) => {
    const [c, g] = neu();
    const tuerme = [];
    let x = -wMax * 0.4;
    for (let i = 0; i < anzahl && x < breit + wMax; i++) {
      const w = (wMin + r() * (wMax - wMin)) * skala;
      // Mitte des Bilds bleibt etwas niedriger, damit Menü und Schriftzug frei stehen
      // Platz fürs Menü links (Mitte der Spalte bei 21,5 % der Breite): dort bleiben die mittleren Türme niedriger
      const frei = opt.mitteFrei && !hoch ? 1 - opt.mitteFrei * Math.exp(-Math.pow((x - RAND - W * 0.2) / (W * 0.14), 2)) : 1;
      const mitte = frei;
      const h = (hMin + r() * (hMax - hMin)) * H * mitte;
      x += w * (opt.dicht ?? 0.9) + r() * w * (opt.luecke ?? 0.5);
      const t = {
        x, fuss: H + 4, w, h, stufen: 1 + Math.floor(r() * 3),
        dach: r() < 0.45 ? 'spitze' : (r() < 0.5 ? 'stufe' : 'flach'),
        fenster: opt.fenster ? opt.fenster * skala : 0, lichtAnteil: opt.lichtAnteil ?? 0.33,
        licht: farben[0], mitte: farben[1], schatten: farben[2], dachFarben: opt.dach || [farben[0], farben[1]],
        gerust: opt.gerust && r() < 0.3 ? opt.gerust : null,
      };
      tuerme.push({ ...t, ...turm(g, t, r, name) });
    }
    // ferne Schichten in die Luft tauchen (Luftperspektive)
    if (opt.toenung) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(opt.toenung[0], opt.toenung[1]); g.fillRect(0, 0, breit, H); g.restore(); }
    dunst(g, breit, H, H * (opt.dunstVon ?? 0.45), opt.dunstFarbe || P.tiefe[2], opt.dunstStaerke ?? 0.9);
    schichten.push({ name, c, tiefe, tuerme });
    return { c, g, tuerme };
  };

  // fern: blass in die Horizontfarbe getaucht, nur Lichtpunkte
  const fernFarben = [mix(P.stein[2], P.himmel[2], 0.55), mix(P.stein[2], P.himmel[1], 0.45), mix(P.stein[2], P.himmel[1], 0.2)];
  ebene('fern', 0.25, 60, 0.32, 0.58, 22, 46, fernFarben, { fenster: 1.6, lichtAnteil: 0.14, mitteFrei: 0.25, toenung: [P.himmel[2], 0.42], dach: [mix(P.dach[2], P.himmel[2], 0.4), mix(P.dach[2], P.himmel[1], 0.4)], dunstVon: 0.5, dunstFarbe: P.tiefe[1], dunstStaerke: 0.85, dicht: 0.75, luecke: 0.6 });
  // mitte: Stein-Schatten mit Mondkante, Dächer in Ziegel, Gerüste, Anker
  const mitteFarben = [mix(P.stein[1], P.stein[2], 0.1), mix(P.stein[2], P.himmel[1], 0.2), mix(P.stein[2], P.tiefe[2], 0.5)];
  const m = ebene('mitte', 0.55, 30, 0.38, 0.64, 40, 78, mitteFarben, { fenster: 2.4, lichtAnteil: 0.2, dach: [P.dach[1], P.dach[2]], gerust: P.metall[1], mitteFrei: 0.4, dunstVon: 0.42, dunstStaerke: 0.92, dicht: 1.05, luecke: 0.9 });
  // Anker (Signalorange) auf einigen mittleren Dächern
  const anker = [];
  for (const t of m.tuerme) {
    if (t.x < RAND + 20 || t.x > breit - RAND - 20) continue;
    if (r() < 0.55) anker.push({ x: t.oben.x + t.oben.w / 2, y: t.oben.spitze - 10 * skala, p: r() * 6.28 });
  }

  // nah: große dunkle Türme am Rand (rahmen das Bild), eine Laufwand mit orangen Streifen, eine Schiene dazwischen
  const [nahC, nahG] = neu();
  const nahFarben = [mix(P.stein[1], P.stein[2], 0.55), P.stein[2], mix(P.stein[2], P.tiefe[2], 0.6)];
  const links = { x: RAND + W * (hoch ? 0.0 : 0.01), fuss: H + 4, w: 130 * skala, h: H * 0.5, stufen: 2, dach: 'stufe', fenster: 3.2 * skala, lichtAnteil: 0.3, licht: nahFarben[0], mitte: nahFarben[1], schatten: nahFarben[2], dachFarben: [P.dach[1], P.dach[2]], gerust: P.metall[2] };
  const rechts = { x: RAND + W * (hoch ? 0.98 : 0.95), fuss: H + 4, w: 175 * skala, h: H * 0.56, stufen: 2, dach: 'spitze', fenster: 3.2 * skala, lichtAnteil: 0.3, licht: nahFarben[0], mitte: nahFarben[1], schatten: nahFarben[2], dachFarben: [P.dach[1], P.dach[2]], gerust: null };
  turm(nahG, links, r, 'nah'); const tr = turm(nahG, rechts, r, 'nah');
  // Laufwand: orange Streifen auf der Mondseite des rechten Turms
  {
    const s = tr.teile[0], x0 = s.x + s.w * 0.02, y0 = s.y + s.h * 0.18;
    nahG.fillStyle = P.orange[1];
    for (let i = 0; i < 3; i++) nahG.fillRect(x0 + i * 6 * skala, y0, 3 * skala, s.h * 0.4);
  }
  dunst(nahG, breit, H, H * 0.55, P.tiefe[2], 0.95);
  // Schiene zwischen den nahen Türmen (wird je Bild mit Funkeln nachgezeichnet, hier nur die Bahn)
  // Schiene vom rechten nahen Turm abwärts nach links, endet frei in der Luft (am Ende fliegt man weiter)
  const sr = tr.teile[0];
  const schiene = { b: { x: sr.x, y: sr.y + sr.h * 0.2 }, a: { x: RAND + W * (hoch ? 0.2 : 0.5), y: H * 0.69 } };
  schiene.k = { x: (schiene.a.x + schiene.b.x) / 2 + W * 0.05, y: schiene.a.y + H * 0.01 };
  schichten.push({ name: 'nah', c: nahC, tiefe: 1, tuerme: [] });

  // Wolkenmeer: drei Bänder mit harten Stufen, als Kachel (wird verschoben)
  const wolken = [];
  const band = (y, hoehe, farben, tempo, dichte) => {
    const kw = Math.ceil(breit * 1.0);
    const c = leinwand(kw * dpr, (hoehe * 2.2) * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr);
    const kreise = [];
    for (let x = -hoehe; x < kw + hoehe; x += hoehe * (0.35 + r() * 0.35) * dichte) kreise.push({ x, r: hoehe * (0.45 + r() * 0.55) });
    // Wrap: Kreise am Rand auf der anderen Seite wiederholen
    const male = (dy, farbe, rs) => {
      g.fillStyle = farbe;
      for (const k of kreise) for (const off of [-kw, 0, kw]) { g.beginPath(); g.arc(k.x + off, hoehe * 1.2 + dy, k.r * rs, 0, 6.283); g.fill(); }
    };
    male(0, farben[0], 1);         // Licht oben (Mond)
    male(hoehe * 0.12, farben[1], 0.98);
    male(hoehe * 0.32, farben[2], 0.95);
    g.fillStyle = farben[2]; g.fillRect(0, hoehe * 1.2 + hoehe * 0.3, kw, hoehe);
    wolken.push({ c, kw, y: y - hoehe * 1.2, tempo, tiefe: 0.4 + (y / H) * 0.6 });
  };
  band(H * 0.80, 40 * skala, [mix(P.wolke[0], P.himmel[2], 0.35), mix(P.wolke[1], P.himmel[2], 0.2), mix(P.wolke[2], P.tiefe[2], 0.2)], 4, 1);
  band(H * 0.89, 55 * skala, [P.wolke[0], P.wolke[1], P.wolke[2]], 9, 1.1);
  band(H * 1.00, 70 * skala, [mix(P.wolke[1], P.wolke[0], 0.3), P.wolke[2], P.tiefe[2]], 16, 1.2);

  return { W, H, breit, horizont, skala, himmel, sterne, mond, schichten, anker, schiene, wolken };
}

// ---------- Schwinger: kleine Figur am Seil zwischen zwei Ankern (zeigt, worum es geht) ----------
function schwingerBahn(sz) {
  const kandidaten = sz.anker.filter(a => a.x > sz.breit * 0.3 && a.x < sz.breit * 0.75);
  if (!kandidaten.length) return null;
  return kandidaten[Math.floor(kandidaten.length / 2)];
}

export function kulisseStarten(canvas, { ruhig = false } = {}) {
  const g = canvas.getContext('2d');
  let sz = null, dpr = 1, lauf = true, raf = 0;
  const maus = { x: 0, y: 0, zx: 0, zy: 0 };
  let aufbruch = -1, t0 = performance.now();
  const spur = [];
  const winde = [];

  function groesse() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    sz = bauen(W, H, dpr);
    sz.schwingAnker = schwingerBahn(sz);
  }

  function wind(t, viele) {
    if (ruhig) return;
    const chance = viele ? 0.5 : 0.025;
    if (Math.random() < chance) winde.push({ x: -80 - Math.random() * 200, y: Math.random() * sz.H * 0.85, l: 60 + Math.random() * 160, v: 700 + Math.random() * 900, d: 1 + Math.random() * 1.6, t });
  }

  function schwinger(t, ox, oy) {
    const a = sz.schwingAnker; if (!a) return;
    const s = sz.skala, L = 120 * s, Z = 7.5;   // Seillänge, Zyklus (s)
    const z = ((t / 1000) % Z);
    // 0–2.6 s: schwingt am Seil von links oben durch den tiefsten Punkt nach rechts, dann löst sie und fliegt im Bogen weiter
    const ax = a.x + ox, ay = a.y + oy;
    let x, y, seil = false;
    const T1 = 2.4;
    if (z < T1) {
      const k = z / T1, w = -1.25 + k * 2.15;      // Winkel von -72° bis +52°
      x = ax + Math.sin(w) * L; y = ay + Math.cos(w) * L; seil = true;
    } else {
      const w = 0.9, vt = 2.15 / T1, v = vt * L;      // Bahngeschwindigkeit beim Lösen
      const x0 = ax + Math.sin(w) * L, y0 = ay + Math.cos(w) * L;
      const vx = Math.cos(w) * v, vy = -Math.sin(w) * v, dt = z - T1, gr = 260 * s;
      x = x0 + vx * dt * 1.15; y = y0 + vy * dt * 1.15 + 0.5 * gr * dt * dt;
    }
    spur.push({ x, y }); if (spur.length > 9) spur.shift();
    if (z < 0.05) spur.length = 0;
    // Seil: gezeichnete Linie mit orangem Kern
    if (seil) {
      g.strokeStyle = rgba(P.orange[2], 0.9); g.lineWidth = 2.2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(x, y); g.stroke();
      g.strokeStyle = P.orange[0]; g.lineWidth = 0.9; g.beginPath(); g.moveTo(ax, ay); g.lineTo(x, y); g.stroke();
    }
    // Tuch: orange Spur hinter der Figur
    if (spur.length > 2) {
      g.strokeStyle = P.orange[1]; g.lineWidth = 2.4 * s; g.lineCap = 'round'; g.beginPath();
      spur.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); g.lineCap = 'butt';
    }
    // Figur: Ultramarin mit heller Mondkante
    g.fillStyle = P.figur[1]; g.beginPath(); g.ellipse(x, y, 3.2 * s, 5.4 * s, 0, 0, 6.283); g.fill();
    g.fillStyle = P.figur[0]; g.beginPath(); g.ellipse(x + 1.1 * s, y - 0.6 * s, 1.6 * s, 4 * s, 0, 0, 6.283); g.fill();
    g.fillStyle = P.figur[1]; g.beginPath(); g.arc(x, y - 7.6 * s, 2.4 * s, 0, 6.283); g.fill();
  }

  function bild(jetzt) {
    if (!sz) return;
    const t = jetzt - t0;
    const { W, H, schichten } = sz;
    maus.x += (maus.zx - maus.x) * 0.05; maus.y += (maus.zy - maus.y) * 0.05;
    const drift = ruhig ? 0 : Math.sin(t / 7000) * 6;
    // Aufbruch (Start gedrückt): Kamera rückt sanft näher, mehr Wind
    let zoom = 1;
    if (aufbruch >= 0) { const k = Math.min(1, (jetzt - aufbruch) / 1100); zoom = 1 + 0.06 * (1 - Math.pow(1 - k, 3)); }

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.translate(W / 2, H * 0.55); g.scale(zoom, zoom); g.translate(-W / 2, -H * 0.55);
    const ver = tiefe => -RAND + (maus.x * 34 + drift) * tiefe;
    const verY = tiefe => maus.y * 10 * tiefe;

    // Himmel und Sterne
    g.drawImage(sz.himmel, ver(0.08), verY(0.08), sz.breit, H);
    const ox0 = ver(0.08), oy0 = verY(0.08);
    for (const s of sz.sterne) {
      const a = s.funkeln && !ruhig ? s.a * (0.55 + 0.45 * Math.sin(t / 1000 * s.f + s.p)) : s.a;
      g.fillStyle = rgba(P.stern, a);
      g.fillRect(s.x + ox0, s.y + oy0, s.g, s.g);
    }
    // Mond mit harten Hof-Stufen und weichem Schein
    {
      const m = sz.mond, mx = m.x + ver(0.12), my = m.y + verY(0.12);
      const puls = ruhig ? 1 : 1 + 0.03 * Math.sin(t / 3500);
      const schein = g.createRadialGradient(mx, my, m.r * 0.8, mx, my, m.r * 6 * puls);
      schein.addColorStop(0, rgba(P.mondlicht, 0.28)); schein.addColorStop(0.4, rgba(P.mondlicht, 0.08)); schein.addColorStop(1, rgba(P.mondlicht, 0));
      g.fillStyle = schein; g.fillRect(mx - m.r * 7, my - m.r * 7, m.r * 14, m.r * 14);
      g.fillStyle = rgba(P.mondlicht, 0.10); g.beginPath(); g.arc(mx, my, m.r * 2.1 * puls, 0, 6.283); g.fill();
      g.fillStyle = rgba(P.mondlicht, 0.14); g.beginPath(); g.arc(mx, my, m.r * 1.45, 0, 6.283); g.fill();
      g.fillStyle = P.mond; g.beginPath(); g.arc(mx, my, m.r, 0, 6.283); g.fill();
      // Schattenstufe auf der linken Seite (Toon)
      g.save(); g.beginPath(); g.arc(mx, my, m.r, 0, 6.283); g.clip();
      g.fillStyle = mix(P.mond, P.mondlicht, 0.7); g.beginPath(); g.arc(mx + m.r * 0.45, my - m.r * 0.1, m.r * 1.05, 0, 6.283); g.rect(mx - m.r * 2, my - m.r * 2, m.r * 4, m.r * 4); g.fill('evenodd');
      g.restore();
    }
    // Ferne und mittlere Türme
    for (const s of schichten) {
      if (s.name === 'nah') continue;
      g.drawImage(s.c, ver(s.tiefe), verY(s.tiefe), sz.breit, H);
      if (s.name === 'mitte') {
        const ox = ver(s.tiefe), oy = verY(s.tiefe);
        // Anker: oranger Ring mit weißem Kern, ruhiges Pulsieren
        for (const a of sz.anker) {
          const x = a.x + ox, y = a.y + oy, pu = ruhig ? 0.6 : 0.5 + 0.5 * Math.sin(t / 900 + a.p);
          const r0 = 5 * sz.skala;
          g.fillStyle = rgba(P.orange[1], 0.12 + 0.12 * pu); g.beginPath(); g.arc(x, y, r0 * 2.6, 0, 6.283); g.fill();
          g.strokeStyle = P.orange[1]; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r0, 0, 6.283); g.stroke();
          g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2);
        }
        if (!ruhig) schwinger(t, ox, oy);
      }
    }
    // Wolken hinter den nahen Türmen (die erste Bank)
    wolkenMalen(t, 0, 1);
    // Nahe Türme und Schiene
    const nah = schichten.find(s => s.name === 'nah');
    const nx = ver(1), ny = verY(1);
    g.drawImage(nah.c, nx, ny, sz.breit, H);
    {
      const { a, b, k } = sz.schiene;
      g.lineCap = 'round';
      g.strokeStyle = P.orange[2]; g.lineWidth = 5 * sz.skala; g.beginPath(); g.moveTo(a.x + nx, a.y + ny); g.quadraticCurveTo(k.x + nx, k.y + ny, b.x + nx, b.y + ny); g.stroke();
      g.strokeStyle = P.orange[1]; g.lineWidth = 2.6 * sz.skala; g.stroke();
      g.strokeStyle = P.orange[0]; g.lineWidth = 0.9 * sz.skala; g.stroke();
      g.lineCap = 'butt';
      // Funke, der die Schiene entlangläuft
      if (!ruhig) {
        const u = 1 - ((t / 2600) % 1), q = 1 - u;
        const x = q * q * a.x + 2 * q * u * k.x + u * u * b.x + nx, y = q * q * a.y + 2 * q * u * k.y + u * u * b.y + ny;
        g.fillStyle = rgba('#FFFFFF', 0.95); g.beginPath(); g.arc(x, y, 2.2 * sz.skala, 0, 6.283); g.fill();
        g.fillStyle = rgba(P.orange[0], 0.35); g.beginPath(); g.arc(x, y, 7 * sz.skala, 0, 6.283); g.fill();
      }
    }
    // Wolkenmeer vorn
    wolkenMalen(t, 1, 3);
    // Wind-Streifen: spitze Keile weiß/eisblau
    wind(t, aufbruch >= 0 && jetzt - aufbruch < 1400);
    for (let i = winde.length - 1; i >= 0; i--) {
      const w = winde[i], dt = (t - w.t) / 1000, x = w.x + w.v * dt, y = w.y + w.v * dt * 0.08;
      if (x - w.l > W + 50) { winde.splice(i, 1); continue; }
      g.fillStyle = rgba(FARBEN.wind.rand, 0.55); g.beginPath(); g.moveTo(x, y); g.lineTo(x - w.l, y - w.d); g.lineTo(x - w.l, y + w.d); g.closePath(); g.fill();
      g.fillStyle = rgba(FARBEN.wind.kern, 0.8); g.beginPath(); g.moveTo(x, y); g.lineTo(x - w.l * 0.5, y - w.d * 0.4); g.lineTo(x - w.l * 0.5, y + w.d * 0.4); g.closePath(); g.fill();
    }
  }
  function wolkenMalen(t, von, bis) {
    for (let i = von; i < bis; i++) {
      const w = sz.wolken[i]; if (!w) continue;
      const v = ruhig ? 0 : ((t / 1000) * w.tempo) % w.kw;
      const x = -RAND + maus.x * 34 * w.tiefe - v, y = w.y + maus.y * 10 * w.tiefe;
      g.drawImage(w.c, x, y, w.kw, w.c.height / dpr);
      g.drawImage(w.c, x + w.kw, y, w.kw, w.c.height / dpr);
    }
  }

  function schleife(jetzt) {
    if (!lauf) return;
    raf = requestAnimationFrame(schleife);
    if (document.hidden) return;
    bild(jetzt);
  }

  const neuBauen = groesse;
  neuBauen();
  let warte = 0;
  const beiGroesse = () => { clearTimeout(warte); warte = setTimeout(() => { neuBauen(); if (ruhig) bild(performance.now()); }, 120); };
  addEventListener('resize', beiGroesse);
  const beiMaus = e => { maus.zx = (e.clientX / innerWidth - 0.5) * -1; maus.zy = (e.clientY / innerHeight - 0.5) * -1; };
  if (!ruhig) addEventListener('pointermove', beiMaus, { passive: true });
  if (ruhig) bild(performance.now()); else raf = requestAnimationFrame(schleife);

  return {
    aufbruch() { aufbruch = performance.now(); if (ruhig) bild(aufbruch + 2000); },
    stop() { lauf = false; cancelAnimationFrame(raf); removeEventListener('resize', beiGroesse); removeEventListener('pointermove', beiMaus); },
  };
}
