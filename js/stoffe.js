// Stoffe: das Material des Spiels als Knoten-Material mit eigenem Licht-Modell. Diesiges Tageslicht, weich und verwittert.
// - Jede Rolle hat drei Farben (Schatten, Mitte, Licht). Himmelslicht von oben füllt zwischen Schatten und Mitte, die Sonne zieht
//   weich ins Licht. Keine harten Kanten, keine Umrisse.
// - Muster (Mauer, Schindeln, Blech, Bretter, Rinde) und Rauschen für Schmutz, Moos und Ausbleichen stecken im Stoff, keine Bilder.
// - Weltschatten kommt aus einer einmal gerechneten Karte (grafik.js), die Figur hat ihre eigene, scharfe.
// - Laternen: die nächsten acht werfen warmes, weiches Licht.
// - Dunst: der wichtigste Größenmaßstab. Was weit weg ist, wird blass und warm, unten liegt Bodennebel.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=r0.6';
import { rauschKarte } from './rauschbild.js?v=r0.6';

const { Fn, If, Loop, abs, attribute, cameraPosition, clamp, color, dFdx, dFdy, dot, exp, float, floor, fract, instanceIndex, int, length, log2, max, min, mix, mod, normalView, normalWorld, normalize, positionWorld, positionGeometry, pow, reflect, select, sign, sin, smoothstep, step, texture, uniform, uniformArray, uv, varying, vec2, vec3, vec4, cross, normalWorldGeometry } = T.TSL;

export const LAMPEN_MAX = 8;
// Licht kommt etwas steiler, als die Sonne am Himmel steht: so bleibt sie im Bild und die Stege bekommen trotzdem Licht
const sonnenRichtung = new T.Vector3(-0.42, 0.66, -0.62).normalize();
const sonnenBild = new T.Vector3(-0.24, 0.36, -0.90).normalize();
// Gemeinsame Werte aller Stoffe, start.js führt Zeit und Laternen nach
export const WELT = {
  zeit: uniform(0),
  sonne: uniform(sonnenRichtung), sonnenBild: uniform(sonnenBild),
  dunstOben: uniform(27), dunstUnten: uniform(-9),
  weite: uniform(560),
  lampen: uniformArray(Array.from({ length: LAMPEN_MAX }, () => new T.Vector4(0, -9999, 0, 1)), 'vec4'),
  lampenZahl: uniform(LAMPEN_MAX, 'int'),
  nass: uniform(1),
  angst: uniform(0),                             // 0 … 1: Requien sind wach, in der Naht gehen die Lichter aus (stuben), die Leute ducken sich (volk.js)
  blutig: uniform(0.12),                         // wie viel Blut an der Figur klebt, 0 … 1 (kampf.js)
  tonSonne: uniform(new T.Vector3(1.05, 1.0, 0.91)), tonSchatten: uniform(new T.Vector3(1, 1, 1)),   // Färbung von Licht und Schatten je Welt
};
export const SONNE = sonnenRichtung;

const C = h => color(h);
const rausch = (uvN) => texture(rauschKarte(), uvN);

export const zufall2 = Fn(([p]) => {
  const q = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar();
  q.addAssign(dot(q, q.yzx.add(33.33)));
  return fract(q.x.add(q.y).mul(q.z));
}).setLayout({ name: 'vlZufall2', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

// ---------- Himmel ohne Wolken: Verlauf und Schein der Sonne hinter dem Dunst (für Kuppel und Dunst) ----------
export const himmelGrund = Fn(([d]) => {
  const y = d.y, m = max(dot(d, WELT.sonnenBild), 0);
  const c = mix(C(PALETTE.himmel[2]), C(PALETTE.himmel[1]), smoothstep(0.02, 0.34, y)).toVar();
  c.assign(mix(c, C(PALETTE.himmel[0]), smoothstep(0.3, 0.9, y)));
  // von der Sonne weg wird der Dunst grauer und dunkler, zu ihr hin warm und hell
  c.mulAssign(mix(vec3(0.66, 0.60, 0.62), vec3(1.04, 1.0, 0.97), smoothstep(-0.75, 0.8, dot(d, WELT.sonnenBild))));
  c.addAssign(C(PALETTE.sonnlicht).mul(pow(m, 7).mul(0.13).add(pow(m, 48).mul(0.18))));
  return mix(C(PALETTE.tiefe[1]), c, smoothstep(-0.2, 0.02, y));
});

// Dunst über eine fertige Farbe legen (p Weltpunkt)
export const dunst = Fn(([farbe, p]) => {
  const v = p.sub(cameraPosition), l = length(v), d = v.div(max(l, 0.001)), c = farbe.toVar();
  const zurSonne = smoothstep(-0.4, 1, dot(d, WELT.sonnenBild));
  // Bodennebel: unten zieht es zu, aus der Nähe bleibt es klar
  const h = smoothstep(WELT.dunstOben, WELT.dunstUnten, p.y).mul(smoothstep(12, 130, l));
  c.assign(mix(c, mix(C(PALETTE.tiefe[1]), C(PALETTE.tiefe[0]), zurSonne), h.mul(0.7)));
  const f = float(1).sub(exp(pow(l.div(WELT.weite), 1.25).negate()));
  c.assign(mix(c, himmelGrund(vec3(d.x, max(d.y, 0.0).mul(0.7).add(0.03), d.z)), f));
  return c;
});

// ---------- Muster: geben (Ton, Fuge, Kante hell, Nässe) zurück ----------
// pix = Größe eines Bildpunkts auf der Fläche in Metern: Linien, die schmaler würden, blenden aus statt zu flimmern
const linie = (d, breite, pix) => float(1).sub(smoothstep(breite, breite.add(pix.mul(1.2)), d)).mul(clamp(float(breite).mul(2.6).div(pix), 0, 1));

const mauer = Fn(([p, n, pix]) => {
  const u = p.x.mul(n.z.negate()).add(p.z.mul(n.x)), v = p.y;
  const H = float(0.62), reihe = floor(v.div(H)), hr = zufall2(vec2(reihe, 3.7));
  const B = hr.mul(0.7).add(1.05), su = u.div(B).add(hr.mul(7.3)).add(mod(reihe, 2).mul(0.5));
  const stein = floor(su), fu = fract(su), fv = fract(v.div(H));
  const du = min(fu, fu.oneMinus()).mul(B), dv = min(fv, fv.oneMinus()).mul(H);
  const r = rausch(vec2(u.mul(0.021), v.mul(0.017)));
  // Mauerwerk liegt nur stellenweise frei, sonst glatter Putz (angedeutete Details statt gleichförmigem Muster)
  const frei = smoothstep(0.5, 0.56, r.r.add(r.b.sub(0.5).mul(0.05)));
  const fern = clamp(float(0.22).div(pix), 0, 1);
  const h = zufall2(vec2(stein, reihe));
  const ton = h.sub(0.5).mul(0.2).mul(frei).add(h.sub(0.5).mul(0.05)).mul(fern);
  const fuge = linie(min(du, dv), float(0.014), pix).mul(frei.mul(0.8).add(0.0));
  const licht = linie(fv.oneMinus().mul(H).sub(0.05).abs(), float(0.016), pix).mul(frei).mul(step(0.35, h));
  // Regenspuren: lange senkrechte Fahnen
  const spur = smoothstep(0.6, 0.63, rausch(vec2(u.mul(0.13), v.mul(0.006))).a).mul(0.09);
  const fleck = smoothstep(0.46, 0.49, rausch(vec2(u.mul(0.008).add(0.3), v.mul(0.011))).a).mul(0.07);
  return vec4(ton.sub(spur).add(fleck).sub(0.02), fuge, licht, 0);
});

const platten = Fn(([p, n, pix]) => {
  const B = float(1.55), q = p.xz.div(B), z = floor(q.y), qx = q.x.add(mod(z, 2).mul(0.5)), s = floor(qx);
  const f = vec2(fract(qx), fract(q.y));
  const d = min(min(f.x, f.x.oneMinus()), min(f.y, f.y.oneMinus())).mul(B);
  const h = zufall2(vec2(s, z).add(17.1));
  const fern = clamp(float(0.6).div(pix), 0, 1);
  const r = rausch(p.xz.mul(0.019)), fein = rausch(p.xz.mul(0.11));
  const ton = h.sub(0.5).mul(0.17).mul(fern).add(smoothstep(0.5, 0.53, r.a.add(fein.b.sub(0.5).mul(0.1))).mul(0.1)).sub(0.05);
  const fuge = linie(d, float(0.02), pix).mul(0.75);
  const licht = linie(d.sub(0.055).abs(), float(0.014), pix).mul(step(0.55, h)).mul(0.8);
  // Pfützen: Inseln mit harter Kante, auf der Platte entlang der Fugen
  const nass = smoothstep(0.625, 0.632, r.r.add(fein.r.sub(0.5).mul(0.16)).add(linie(d, float(0.05), pix).mul(0.02)));
  return vec4(ton, fuge, licht, nass);
});

// Dachziegel: Reihen quer zum Gefälle, unten rund, jede Reihe wirft eine Schattenlinie auf die nächste
const ziegel = Fn(([p, n, pix]) => {
  const t = normalize(vec3(n.z.negate(), 0, n.x).add(vec3(0.0001, 0, 0))), s = cross(n, t);
  const u = dot(p, t).div(0.46), v0 = dot(p, s).div(0.5);
  const v = select(s.y.lessThan(0), v0.negate(), v0);
  const fu0 = fract(u), rund = pow(abs(fu0.sub(0.5)).mul(2), 2.2).mul(0.24);
  const v1 = v.add(0), z = floor(v1), versatz = mod(z, 2).mul(0.5), uu = u.add(versatz), s1 = floor(uu), fu = fract(uu);
  const r2 = pow(abs(fu.sub(0.5)).mul(2), 2.4).mul(0.26).add(rund.mul(0));
  const fv = fract(v1), unten = fv.sub(r2);            // unter 0: hier schaut die Reihe darunter hervor
  const h = zufall2(vec2(s1, z).add(5.3));
  const fern = clamp(float(0.16).div(pix), 0, 1);
  const kante = linie(abs(unten).mul(0.5), float(0.02), pix);
  const spalt = linie(min(fu, fu.oneMinus()).mul(0.46), float(0.01), pix).mul(step(0, unten)).mul(0.5);
  const ton = h.sub(0.5).mul(0.3).mul(fern).sub(step(unten, 0).mul(0.18).mul(fern)).add(rausch(vec2(u, v).mul(0.03)).r.sub(0.5).mul(0.2));
  return vec4(ton, max(kante, spalt), linie(abs(unten.sub(0.12)).mul(0.5), float(0.014), pix).mul(step(0.5, h)).mul(0.7), 0);
});

const blech = Fn(([p, n, pix]) => {
  const flach = step(0.7, abs(n.y));
  const u = mix(p.x.mul(n.z.negate()).add(p.z.mul(n.x)), p.x, flach), v = mix(p.y, p.z, flach);
  const q = vec2(u.div(1.3), v.div(1.7)), z = floor(q), f = fract(q);
  const d = min(min(f.x, f.x.oneMinus()).mul(1.3), min(f.y, f.y.oneMinus()).mul(1.7));
  const h = zufall2(z.add(41.7)), fern = clamp(float(0.4).div(pix), 0, 1);
  const g = vec2(f.x.mul(1.3), f.y.mul(1.7)), k = fract(g.div(0.26)).sub(0.5).mul(0.26);
  const nah = step(d, 0.13).mul(step(0.03, d));
  const niete = float(1).sub(smoothstep(0.022, float(0.022).add(pix), length(k))).mul(nah).mul(clamp(float(0.03).div(pix), 0, 1));
  const rost = smoothstep(0.58, 0.6, rausch(vec2(u.mul(0.05), v.mul(0.022))).r);
  return vec4(h.sub(0.5).mul(0.18).mul(fern).sub(rost.mul(0.14)), linie(d, float(0.014), pix), niete.mul(0.9), 0);
});

const bretter = Fn(([p, n, pix]) => {
  const flach = step(0.7, abs(n.y));
  const u = mix(p.x.mul(n.z.negate()).add(p.z.mul(n.x)), p.x.add(p.z.mul(0.0001)), flach).div(0.3), v = mix(p.y, p.z, flach);
  const s = floor(u), f = fract(u), h = zufall2(vec2(s, 9.1)), l = v.div(2.6).add(h.mul(5)), q = fract(l);
  const d = min(min(f, f.oneMinus()).mul(0.3), min(q, q.oneMinus()).mul(2.6));
  const ton = zufall2(vec2(s, floor(l))).sub(0.5).mul(0.26).mul(clamp(float(0.12).div(pix), 0, 1));
  return vec4(ton.add(rausch(vec2(u.mul(0.7), v.mul(0.05))).b.sub(0.5).mul(0.12)), linie(d, float(0.012), pix), 0, 0);
});

// Rinde der Riesenbäume: lange senkrechte Risse, die sich winden, in Schollen gebrochen. Braucht uv = (Bogenmaß, Höhe) in Metern
const rinde = Fn(([pix]) => {
  const q = uv(), w = rausch(vec2(q.x.mul(0.035), q.y.mul(0.012))), x = q.x.add(w.r.sub(0.5).mul(3.4)).div(0.95), s = floor(x), f = fract(x);
  const h = zufall2(vec2(s, 4.1)), y = q.y.div(h.mul(2.6).add(2.4)).add(h.mul(9)), g = fract(y), k = zufall2(vec2(s, floor(y)));
  const d = min(f, f.oneMinus()).mul(0.95), breit = w.b.mul(0.11).add(0.03), fern = clamp(float(0.5).div(pix), 0, 1);
  const riss = linie(d, breit, pix), bruch = linie(min(g, g.oneMinus()).mul(4).add(abs(f.sub(0.5)).mul(0.5)), float(0.05), pix).mul(step(0.4, k));
  const moos = smoothstep(0.46, 0.68, rausch(vec2(q.x.mul(0.03).add(0.4), q.y.mul(0.03))).a.add(rausch(q.mul(0.17)).b.sub(0.5).mul(0.22)).add(smoothstep(24, 0, q.y).mul(0.2)));
  return vec4(k.sub(0.5).mul(0.3).mul(fern), max(riss, bruch).mul(0.95), linie(abs(d.sub(breit.add(0.06))), float(0.022), pix).mul(step(0.45, k)).mul(0.8), moos);
});

// Grabnischen: ein Raster aus Rundbogen-Öffnungen, jede mit gerechneter Tiefe (der Blickstrahl läuft in die Nische hinein), Kerze und
// Totenmaske. So hat ein Turm Hunderte Gräber und kostet kein Dreieck mehr. Braucht uv = (Bogenmaß, Höhe) in Metern, senkrechte Wand
export const NISCHE = { b: 2.6, h: 3.5 };
function nischen(c, p, n, pix, M, S) {
  const W = 0.8, U = 0.62, K = 1.98, TIEF = 1.2, q = uv().div(vec2(NISCHE.b, NISCHE.h)), z = floor(q), f = fract(q).sub(vec2(0.5, 0)).mul(vec2(NISCHE.b, NISCHE.h)).toVar();
  const h = zufall2(z.add(23.7)).toVar(), h2 = zufall2(z.add(71.3)).toVar(), zu = step(h, 0.2), an = step(0.4, h), fern = smoothstep(0.35, 1.3, pix);
  const d = max(length(vec2(f.x, max(f.y.sub(K), 0))).sub(W), float(U).sub(f.y)).toVar(), offen = mix(smoothstep(pix.mul(0.6), pix.mul(-0.6), d), 0.3, fern).mul(zu.oneMinus()).toVar();
  // Rahmen und verschlossene Gräber: helle Laibung, dunkle Fuge, eine Platte mit eingeritzter Linie
  const klar = fern.oneMinus(), rand = smoothstep(0, 0.02, d).mul(smoothstep(0.24, 0.2, d));
  c.mulAssign(rand.mul(0.24).mul(klar).add(1)); c.mulAssign(float(1).sub(linie(abs(d.sub(0.23)), float(0.02), pix).mul(0.45)));
  c.mulAssign(float(1).sub(linie(abs(d), float(0.03), pix).mul(zu).mul(0.6))); c.mulAssign(float(1).sub(linie(abs(f.x), float(0.014), pix).mul(step(d, -0.2)).mul(zu).mul(0.5)));
  // Strahl in die Nische: Rückwand, Laibung, Sohle oder Bogen, was zuerst kommt
  const V = normalize(p.sub(cameraPosition)), r = vec3(dot(V, vec3(n.z.negate(), 0, n.x)), V.y, max(dot(V, n).negate(), 0.03)).toVar(), o = vec3(f, 0);
  const tz = float(TIEF).div(r.z), tx = float(W).mul(sign(r.x)).sub(f.x).div(select(abs(r.x).lessThan(0.001), float(0.001), r.x)), ty = select(r.y.lessThan(0), float(U), float(K + W * 0.8)).sub(f.y).div(select(abs(r.y).lessThan(0.001), float(0.001), r.y));
  const t = min(tz, min(max(tx, 0), max(ty, 0))).toVar(), e = o.add(r.mul(t)).toVar(), L = vec3(0, U + 0.62, 0.6);
  const wand = select(t.greaterThanEqual(tz.sub(0.001)), float(0.62), select(ty.lessThan(tx), float(0.95), float(0.72)));
  const l = length(e.sub(L)), flack = sin(WELT.zeit.mul(h2.mul(5).add(6)).add(h.mul(90))).mul(0.1).add(0.92), warm = an.mul(flack).div(l.mul(l).mul(2.4).add(0.55));
  const i = mix(S.mul(0.5), M.mul(0.5), smoothstep(TIEF, 0, e.z).mul(0.6)).toVar(); i.addAssign(C(PALETTE.lampe[1]).mul(warm).mul(wand).mul(0.62));
  // Maske an der Rückwand, von unten beleuchtet
  const g = vec2(e.x.div(0.37), e.y.sub(1.72).div(0.52)), ga = length(g), ge = smoothstep(1, 0.93, ga).mul(step(TIEF - 0.02, e.z)).mul(step(h2, 0.72)), auge = smoothstep(0.05, 0.03, abs(g.y.sub(0.12).add(abs(abs(g.x).sub(0.42)).mul(0.2)))).mul(step(abs(abs(g.x).sub(0.42)), 0.24)), nase = smoothstep(0.12, 0.02, abs(g.x)).mul(step(g.y, 0.1)).mul(step(-0.34, g.y));
  i.assign(mix(i, C(PALETTE.maske[1]).mul(warm.mul(1.5).add(0.3)).mul(float(1).sub(ga.mul(ga).mul(0.4))).mul(float(1).sub(auge.mul(0.75))).mul(nase.mul(0.3).add(1)), ge.mul(klar)));
  // Kerze und Flamme. Weit weg wird die Flamme breiter und blasser, statt zu flimmern
  const kt = f.x.negate().mul(r.x).add(r.z.mul(0.6)).div(max(r.x.mul(r.x).add(r.z.mul(r.z)), 0.001)), k = o.add(r.mul(kt)), kd = length(vec2(k.x, k.z.sub(0.6)));
  i.assign(mix(i, C(PALETTE.hell[0]).mul(warm.mul(0.5).add(0.35)), smoothstep(0.1, 0.085, kd).mul(step(k.y, U + 0.5)).mul(step(U, k.y)).mul(step(kt, t.add(0.02))).mul(an.mul(0.6).add(0.4)).mul(klar)));
  const w = L.sub(o), ft = dot(w, r), fd = length(o.add(r.mul(ft)).sub(L).mul(vec3(1, 0.55, 1))), fr = max(float(0.085), pix.mul(0.8));
  i.addAssign(C(PALETTE.lampe[0]).mul(smoothstep(fr, fr.mul(0.35), fd)).mul(an).mul(flack).mul(clamp(float(0.24).div(fr), 0, 1.7)).mul(step(ft, t.add(0.05))));
  c.assign(mix(c, i, offen));
  // Aus manchen Gräbern läuft es heraus, über die Kante und die Wand hinunter bis ins nächste Feld
  // Jahrzehnte davon: breite, braunrote Schlieren den ganzen Turm hinunter
  { const alt = rausch(vec2(uv().x.mul(0.115), p.y.mul(0.009))).rg, st = smoothstep(0.5, 0.72, alt.r).mul(alt.g.mul(0.8).add(0.4)).mul(offen.oneMinus()).min(1); c.mulAssign(mix(vec3(1, 1, 1), vec3(0.66, 0.36, 0.31), st.mul(0.85))); }
  laeufe(c, p, n, pix, M, { z, f, W, U, H: NISCHE.h, viel: float(0.17) });
}
// Blut läuft aus einem Feld des Rasters über die Kante und die Wand hinunter bis ins nächste Feld. viel = Anteil der Felder
function laeufe(c, p, n, pix, M, { z, f, W, U, H, viel }) {
  // Oben ein nasser Saum, darunter lösen sich einzelne Läufe: je tiefer, desto weniger kommen an
  const hoch = zufall2(z.add(vec2(0, 1)).add(131.7)), hier = zufall2(z.add(131.7)), bahn = rausch(vec2(uv().x.mul(2.6).add(p.y.mul(0.05)), z.y.mul(0.37).add(0.21))).rg, y0 = select(hier.lessThan(viel), float(U + 0.05).sub(f.y), select(hoch.lessThan(viel), float(H + U).sub(f.y), float(-1))).toVar();
  const schwelle = y0.div(y0.add(2.4)).mul(0.66).add(0.24), seite = smoothstep(W + 0.02, W - 0.45, abs(f.x)), lauf = smoothstep(schwelle.sub(0.03), schwelle.add(0.05), bahn.r.mul(seite.mul(0.5).add(0.5))).mul(seite.mul(3).min(1));
  c.assign(mix(c, mix(C(PALETTE.blut[2]), C(PALETTE.blut[1]), bahn.g.mul(0.7)).mul(M.g.mul(1.3).add(0.4)).add(schein(p, n, float(0.3))), step(0, y0).mul(lauf).mul(float(1).sub(smoothstep(0.35, 1.4, pix))).mul(0.88)));
}

// Wohnstuben in der Naht (naht.js): ein Raster aus Fenstern, jedes mit gerechneter Tiefe wie die Grabnischen. Drinnen eine Lampe, Bretter,
// Pritschen und jemand, der steht oder auf und ab geht, manchmal ein Vorhang. Was die Requien erreichen (unter etwa 30 m), ist aufgerissen,
// dunkel und voll Blut, quer darüber die Spuren ihrer Finger. Bei Angst gehen die Lichter aus. Braucht uv = (Bogenmaß, Höhe) in Metern
export const STUBE = { b: 3.5, h: 3.7 };
function stuben(c, p, n, pix, M, S) {
  // Jede Reihe ist versetzt, jedes Fenster anders groß und etwas schief: gebaut hat hier jeder selbst
  const TIEF = 2.6, B = vec2(STUBE.b, STUBE.h), q0 = uv().div(B), q = vec2(q0.x.add(zufall2(vec2(floor(q0.y), 3.3))), q0.y), z = floor(q);
  const h = zufall2(z.add(11.9)).toVar(), h2 = zufall2(z.add(47.3)).toVar(), h3 = zufall2(z.add(83.1)).toVar(), h4 = zufall2(z.add(131.3)).toVar(), schief = h3.sub(0.5).mul(0.13), f0 = fract(q).sub(vec2(0.5, 0)).mul(B), f = vec2(f0.x.add(f0.y.sub(1.7).mul(schief)).add(h.sub(0.5).mul(0.6)), f0.y.sub(f0.x.mul(schief))).toVar();
  const U = h4.mul(0.5).add(0.42), O = h2.mul(0.7).add(2.1), zu = step(h4, 0.2).toVar(), nah = clamp(float(0.5).div(pix), 0, 1), fern = smoothstep(0.5, 1.7, pix), klar = fern.oneMinus();
  const riss = rausch(uv().mul(0.21)).rg, tot = step(p.y.add(h.sub(0.5).mul(20)), 27).toVar(), W = h3.mul(0.62).add(0.58);
  const d = max(abs(f.x).sub(W), max(U.sub(f.y), f.y.sub(O))).sub(riss.r.sub(0.42).mul(tot).mul(2.1)).toVar(), offen = mix(smoothstep(pix.mul(0.6), pix.mul(-0.6), d).mul(zu.mul(tot.oneMinus()).oneMinus()), 0.3, fern).toVar();
  // Rahmen aus Balken, darüber ein Brett, das Schatten wirft; darunter alte Schlieren
  const rand = smoothstep(0, 0.02, d).mul(smoothstep(0.21, 0.18, d)).mul(tot.oneMinus()); c.mulAssign(rand.mul(0.45).mul(nah).add(1)); c.mulAssign(float(1).sub(linie(abs(d.sub(0.2)), float(0.03), pix).mul(0.55)));
  c.mulAssign(float(1).sub(smoothstep(0.42, 0.05, f.y.sub(O.add(0.22))).mul(step(O.add(0.2), f.y)).mul(step(abs(f.x), W.add(0.4))).mul(0.4).mul(nah)));
  // mit Brettern vernagelt
  { const s = f.y.add(f.x.mul(h2.sub(0.5)).mul(0.5)).div(0.46), k = abs(fract(s).sub(0.5)).mul(0.46), brett = zu.mul(tot.oneMinus()).mul(step(d, 0.1)).mul(nah); c.mulAssign(brett.mul(zufall2(vec2(floor(s), h.mul(77))).mul(0.6).sub(0.1)).add(1)); c.mulAssign(float(1).sub(linie(float(0.23).sub(k), float(0.03), pix).mul(brett).mul(0.8))); }
  // Strahl in die Stube
  const V = normalize(p.sub(cameraPosition)), r = vec3(dot(V, vec3(n.z.negate(), 0, n.x)), V.y, max(dot(V, n).negate(), 0.03)).toVar(), o = vec3(f, 0), W1 = 1.9, U1 = U.sub(0.35), O1 = O.add(0.12);
  const tz = float(TIEF).div(r.z), tx = float(W1).mul(sign(r.x)).sub(f.x).div(select(abs(r.x).lessThan(0.001), float(0.001), r.x)), ty = select(r.y.lessThan(0), U1, O1).sub(f.y).div(select(abs(r.y).lessThan(0.001), float(0.001), r.y));
  const t = min(tz, min(max(tx, 0), max(ty, 0))).toVar(), e = o.add(r.mul(t)).toVar(), hinten = step(tz.sub(0.001), t), L = vec3(h3.sub(0.5).mul(1.7), O.sub(0.42), 1.35);
  const an = step(mix(0.3, 1.02, clamp(WELT.angst.mul(1.5).sub(h3.mul(0.5)), 0, 1)), h).mul(tot.oneMinus()).toVar(), flack = sin(WELT.zeit.mul(h2.mul(4).add(3)).add(h.mul(90))).mul(0.07).add(0.95), l = length(e.sub(L)), warm = an.mul(flack).div(l.mul(l).mul(0.55).add(0.5));
  const latte = linie(abs(fract(e.x.add(e.z).div(0.42)).sub(0.5)).mul(0.42), float(0.02), pix).mul(0.35), pritsche = max(smoothstep(0.07, 0.05, abs(e.y.sub(1.05))), smoothstep(0.07, 0.05, abs(e.y.sub(1.9)))).mul(step(0.45, h2)).mul(hinten).mul(step(e.x.mul(sign(h3.sub(0.5))), 0.3));
  const i = mix(S.mul(0.42), M.mul(0.5), smoothstep(TIEF, 0, e.z).mul(0.6)).toVar(); i.addAssign(C(PALETTE.lampe[1]).mul(warm).mul(mix(0.9, 0.62, hinten)).mul(0.72)); i.mulAssign(float(1).sub(latte.mul(klar))); i.mulAssign(float(1).sub(pritsche.mul(0.6).mul(klar)));
  // In den aufgerissenen Stuben klebt es an den Wänden
  i.assign(mix(i, C(PALETTE.blut[1]).mul(0.42), tot.mul(smoothstep(0.4, 0.62, riss.g)).mul(0.85)));
  // Lampe an einem Draht
  { const w = L.sub(o), ft = dot(w, r), fd = length(o.add(r.mul(ft)).sub(L)), fr = max(float(0.11), pix.mul(0.8)); i.addAssign(C(PALETTE.lampe[0]).mul(smoothstep(fr, fr.mul(0.3), fd)).mul(an).mul(flack).mul(clamp(float(0.3).div(fr), 0, 1.6)).mul(step(ft, t.add(0.05)))); }
  // Jemand steht darin: Kopf, Schultern, Kittel, als Schatten vor dem Licht
  { const tp = float(1.7).div(r.z), k = o.add(r.mul(tp)), geht = sin(WELT.zeit.mul(h.mul(0.35).add(0.12)).add(h2.mul(60))).mul(step(0.5, h3)).mul(0.6), gx = k.x.sub(h2.sub(0.5).mul(1.3)).sub(geht), gy = k.y.sub(U1).div(h.mul(0.16).add(0.9)), s = abs(gx);
    const kopf = length(vec2(gx, gy.sub(1.56).mul(0.86))).sub(0.125), leib = max(s.sub(mix(0.17, 0.25, smoothstep(0.85, 1.28, gy))), abs(gy.sub(1.05)).sub(0.32)), rock = max(s.sub(gy.negate().mul(0.13).add(0.3)), gy.sub(0.8)), wer = min(kopf, min(leib, rock));
    i.assign(mix(i, S.mul(0.3).add(C(PALETTE.lampe[2]).mul(warm).mul(0.1)), smoothstep(pix.mul(0.8).add(0.015), 0, wer).mul(step(tp, t.add(0.01))).mul(step(h3, 0.62)).mul(an).mul(klar))); }
  // Vorhang: rostiges Tuch, das Licht scheint hindurch
  { const tief = h3.mul(1.3).add(0.75), falte = sin(f.x.mul(17).add(h.mul(30)).add(sin(f.y.mul(2)).mul(0.6))).mul(0.16).add(0.84), haengt = step(0.74, h2).mul(step(tief, f.y)).mul(tot.oneMinus()); i.assign(mix(i, C(PALETTE.banner[0]).mul(falte).mul(an.mul(flack).mul(0.75).add(0.22)), haengt.mul(0.94))); }
  c.assign(mix(c, i, offen));
  // Unten hat es die Wand getränkt, weiter oben laufen nur Schlieren
  { const alt = rausch(vec2(uv().x.mul(0.09), p.y.mul(0.011))).rg, hoch = smoothstep(48, 10, p.y), st = smoothstep(float(0.66).sub(hoch.mul(0.3)), 0.8, alt.r).mul(alt.g.mul(0.7).add(0.5)).min(1); c.mulAssign(mix(vec3(1, 1, 1), vec3(0.6, 0.28, 0.24), st.mul(offen.mul(-0.7).add(1)).mul(0.9))); }
  // Finger: vier Furchen nebeneinander, schräg über mehrere Stuben gezogen
  { const G = vec2(19, 17), g = floor(uv().div(G)), k = zufall2(g.add(5.7)), k2 = zufall2(g.add(29.3)), e2 = fract(uv().div(G)).sub(0.5).mul(G), a = k2.sub(0.5).mul(1.1), x = e2.x.mul(a.cos()).add(e2.y.mul(a.sin())), y = e2.y.mul(a.cos()).sub(e2.x.mul(a.sin())), nr = floor(x.div(1.25).add(2)), fx = fract(x.div(1.25)).sub(0.5).mul(1.25);
    const lang = smoothstep(6.6, 4.5, abs(y.add(nr.sub(1.5).abs().mul(0.9)))), breit = lang.mul(riss.g.mul(0.22).add(0.09)), da = step(k, 0.5).mul(step(0, nr)).mul(step(nr, 3)).mul(step(p.y, 40)).mul(lang).toVar(), tief = smoothstep(breit.add(pix), breit.sub(pix), abs(fx)).mul(da);
    c.assign(mix(c, mix(C(PALETTE.blut[2]), C(PALETTE.blut[1]).mul(0.7), riss.r).mul(0.8), tief.mul(0.92))); c.addAssign(M.mul(0.3).mul(linie(abs(abs(fx).sub(breit).sub(0.05)), float(0.03), pix)).mul(da)); }
  laeufe(c, p, n, pix, M, { z, f, W: 0.95, U: 0.6, H: STUBE.h, viel: tot.mul(0.55).add(0.05) });
}

// Wo der Dunst den Himmel spiegelt: nasser Schein auf Blut und Fleisch (n Flächennormale, nass 0 … 1)
const schein = (p, n, nass) => { const V = normalize(cameraPosition.sub(p)), R = reflect(V.negate(), n); return himmelGrund(vec3(R.x, max(R.y, 0.05), R.z)).mul(pow(float(1).sub(max(dot(n, V), 0)), 3).mul(0.3).add(0.03)).add(C(PALETTE.sonnlicht).mul(pow(max(dot(R, WELT.sonne), 0), 26).mul(0.4))).mul(nass); };
// Muster ohne Bildpunkt-Ableitung lesen (in Verzweigungen ist sie verboten): Stufe aus der Größe des Bildpunkts, mal = Wiederholungen je m
const rauschFest = (uvN, pix, mal) => texture(rauschKarte(), uvN).level(max(log2(pix.mul(256 * mal)), 0));

// Zugenähte Bäume: In der Rinde klaffen lange Schnitte, mit grobem Seil vernäht, der Rand wulstig vernarbt. Darunter ist kein Holz, sondern
// Fleisch. Manche Naht ist von innen aufgerissen, daraus läuft es den Stamm hinunter. dichte 0 … 1 kommt aus der Geometrie (ton.a),
// h = Licht auf der Fläche. Braucht uv = (Bogenmaß, Höhe) in Metern
function naehte(c, p, n, pix, h, dichte) {
  const G = vec2(17, 27), q = uv(), z = floor(q.div(G)), w = zufall2(z.add(3.3)).toVar(), w2 = zufall2(z.add(57.1)).toVar();
  If(w.lessThan(dichte.mul(0.8).add(0.09)).and(pix.lessThan(0.42)), () => {
    const e = fract(q.div(G)).sub(0.5).mul(G).toVar(), f = e.sub(vec2(w2.sub(0.5).mul(5), w2.mul(9).sub(1))).toVar(), r = rauschFest(q.mul(0.05), pix, 0.05).rgb.toVar(), faser = rauschFest(q.mul(vec2(0.34, 0.07)), pix, 0.34).g.toVar();
    const x = f.x.add(f.y.mul(w2.sub(0.5)).mul(0.5)).add(r.r.sub(0.5).mul(2.4)).toVar(), L = w.mul(16).add(4).min(7.6).toVar(), y = f.y.div(L), rund = max(float(1).sub(y.mul(y)), 0).toVar(), auf = step(0.52, w2);
    const breit = rund.mul(mix(0.24, 1.45, auf)).mul(r.g.mul(0.7).add(0.55)).toVar(), ax = abs(x).toVar(), wulst = smoothstep(breit.add(rund.mul(1.05)), breit.add(rund.mul(0.18)), ax).mul(step(0.02, rund)), innen = smoothstep(breit.add(pix.mul(0.5)), breit.sub(pix.mul(0.5)).mul(0.86), ax).mul(step(0.02, rund)).toVar();
    // Blut: beginnt unten in der Wunde, jede Bahn kommt verschieden weit, alt ist es fast schwarz
    const bahn = rauschFest(vec2(q.x.mul(0.55).add(r.r.mul(0.16)), 0.17), pix, 0.55).rg.toVar(), ab = f.y.add(L.mul(0.2)).negate(), lang = bahn.r.mul(bahn.r).mul(44).sub(3).mul(auf.mul(0.65).add(0.35)), unten = smoothstep(0, 2.5, e.y.add(13.5));
    const lauf = smoothstep(lang, lang.sub(0.5), ab).mul(step(0, ab)).mul(smoothstep(1.5, 1.1, abs(x).div(mix(0.7, 1.5, auf)))).mul(unten).toVar();
    c.assign(mix(c, mix(C(PALETTE.blut[2]), C(PALETTE.blut[1]), bahn.g.mul(0.9)).mul(h).add(schein(p, n, float(0.5))), lauf.mul(0.92)));
    c.assign(mix(c, mix(C(PALETTE.narbe[2]), C(PALETTE.narbe[1]), h.mul(faser.mul(0.6).add(0.5))).mul(1.1), wulst.mul(0.8)));
    // offenes Fleisch: zur Mitte hin dunkel, Fasern quer, nass
    const t = ax.div(max(breit, 0.01)), fl = mix(C(PALETTE.blut[2]), mix(C(PALETTE.fleisch[1]), C(PALETTE.fleisch[0]), faser), smoothstep(0.25, 1, t).mul(mix(1, 0.8, auf))).mul(h).add(schein(p, normalize(n.add(r.sub(0.5).mul(0.6))), float(1.2)));
    c.assign(mix(c, fl, innen));
    // grobe Stiche: Seil quer über die Naht; wo sie aufgerissen ist, hängen nur noch Enden am Rand
    const s = f.y.div(1.25), nr = floor(s), hz = zufall2(vec2(nr, w.mul(91))), sy = fract(s).sub(0.5).mul(1.25).add(x.mul(hz.sub(0.5)).mul(0.7)), reicht = breit.add(hz.mul(0.45)).add(0.5), ganz = max(step(auf, 0.5), step(0.72, hz));
    const seil = smoothstep(float(0.095).add(pix), 0.095, abs(sy)).mul(step(ax, reicht)).mul(max(ganz, step(breit.mul(0.8), ax))).mul(step(abs(f.y), L.mul(0.93))), loch = smoothstep(0.24, 0.08, length(vec2(ax.sub(reicht), sy))).mul(step(abs(f.y), L.mul(0.93)));
    c.assign(mix(c, C(PALETTE.blut[2]).mul(h), loch.mul(0.9))); c.assign(mix(c, mix(C(PALETTE.seil[2]), C(PALETTE.seil[1]), smoothstep(0.07, -0.05, sy)).mul(h), seil));
  });
}
// Waldboden: Matsch, Laub, dünne Wurzeln wie Adern, hier und da steht Blut
function erde(c, p, pix, h) {
  const r = rausch(p.xz.mul(0.013)).rgb, fein = rausch(p.xz.mul(0.16)).rgb, nah = clamp(float(0.3).div(pix), 0, 1), ader = abs(rausch(p.xz.mul(0.021).add(r.r.mul(0.09))).a.sub(0.5));
  c.mulAssign(r.r.mul(0.9).add(0.55)); c.mulAssign(float(1).sub(smoothstep(0.5, 0.62, r.b.mul(0.4).add(fein.r.mul(0.6))).mul(0.28)));
  c.assign(mix(c, mix(C(PALETTE.laub[1]), C(PALETTE.laub[0]), fein.b).mul(h), smoothstep(0.6, 0.66, fein.g).mul(nah).mul(0.6)));
  const wurzel = smoothstep(0.016, 0.004, ader).mul(nah).toVar(); c.assign(mix(c, mix(C(PALETTE.rinde[2]), C(PALETTE.fleisch[1]), fein.r).mul(h), wurzel.mul(0.8)));
  const lache = smoothstep(0.612, 0.632, r.r.add(fein.g.sub(0.5).mul(0.05))).toVar(); c.assign(mix(c, mix(C(PALETTE.blut[1]), C(PALETTE.blut[2]), smoothstep(0.62, 0.67, r.r)).mul(h).add(schein(p, normalize(vec3(fein.r.sub(0.5).mul(0.06), 1, fein.b.sub(0.5).mul(0.06))), float(1))), lache.mul(0.94)));
}

const MUSTER = { stein: 'mauer', stein2: 'mauer', stein3: 'mauer', dach: 'ziegel', schiefer: 'ziegel', metall: 'blech', eisen: 'blech', holz: 'bretter' };

// ---------- Licht-Modell ----------
class WeichLicht extends T.LightingModel {
  constructor(stoff) { super(); this.s = stoff; }
  start(builder) {
    this.k = float(0).toVar('rqSonne'); this.fig = float(1).toVar('rqFigur');
    super.start(builder);
  }
  // lightColor ist Lichtfarbe × Schatten; die Lichter sind weiß, darum reicht der Rotkanal
  direct({ lightDirection, lightColor, lightNode }) {
    if (lightNode.light.userData.nurFigur) { if (!this.s.o.figur) this.fig.mulAssign(lightColor.r); }
    else this.k.addAssign(dot(normalView, lightDirection).mul(0.86).add(0.14).clamp().mul(lightColor.r));
  }
  finish(builder) { builder.context.outgoingLight.assign(faerben(this.s.o, this.k.mul(this.fig))); }
}

// aus dem Sonnen-Anteil k die fertige Farbe
function faerben(o, k0) {
  const [l, m, s] = PALETTE[o.rolle];
  const M = C(m), S = C(s), L = C(l);
  const p = positionWorld, n = normalWorld;
  const pix = max(length(dFdx(p)), length(dFdy(p))).toVar();
  const t = o.ton ? varying(attribute('ton', 'vec4')) : vec4(0.5, 0.5, 0.5, 0);
  const mu = vec4(0).toVar();
  const art = o.muster === undefined ? MUSTER[o.rolle] : o.muster;
  if (art === 'mauer') mu.assign(select(n.y.greaterThan(0.75), platten(p, n, pix), mauer(p, n, pix)));
  else if (art === 'nischen') mu.assign(mauer(p, n, pix).mul(vec4(1, 0.3, 0.3, 0)));
  else if (art === 'stuben') mu.assign(bretter(p, n, pix));
  else if (art === 'ziegel') mu.assign(ziegel(p, n, pix));
  else if (art === 'blech') mu.assign(blech(p, n, pix));
  else if (art === 'bretter') mu.assign(bretter(p, n, pix));
  else if (art === 'rinde') { mu.assign(rinde(pix)); }
  // Himmelslicht: oben hell, nach unten dunkel, zur Sonnenseite eine Spur wärmer
  const seite = dot(n, normalize(vec3(WELT.sonne.x, 0, WELT.sonne.z))).mul(0.5).add(0.5);
  const himmel = n.y.mul(0.5).add(0.5), fuell = himmel.mul(himmel).mul(0.62).add(seite.mul(0.2)).add(0.1);
  const sonne = smoothstep(0.02, 0.92, k0);
  const c = mix(S, M, clamp(fuell, 0, 1)).toVar();
  c.mulAssign(WELT.tonSchatten);
  c.assign(mix(c, mix(M, L, 0.86).mul(WELT.tonSonne), sonne));
  if (o.volk) { const i = zufall2(vec2(float(instanceIndex), 7.3)), k = select(i.lessThan(0.3), C(PALETTE.leinen[1]).mul(0.72), select(i.lessThan(0.5), C(PALETTE.leder[0]).mul(0.8), select(i.lessThan(0.75), C(PALETTE.kohle[0]).mul(0.7), C(PALETTE.rost[1])))); c.assign(mix(c, k.mul(mix(0.35, 1.15, clamp(fuell.mul(0.7).add(sonne.mul(0.7)), 0, 1))).mul(WELT.tonSchatten).mul(vec3(1.06, 0.95, 0.88)), t.a)); }   // Leute (volk.js): ton.a = Kleid, je Mensch eine andere Farbe
  if (o.ton) c.mulAssign(t.rgb.mul(2));
  // Altes Blut und offene Risse an der Figur: Attribut blut aus der GLB (x = getrocknetes Blut, y = rohes Fleisch). Den Rand macht das Rauschen
  if (o.figur && o.ton && !o.sauber) {
    const w = varying(attribute('blut', 'vec4')), q = varying(positionGeometry), a = rausch(q.xy.mul(2.7).add(q.z.mul(1.9))).rgb, b = rausch(q.yz.mul(7.1).add(q.x.mul(4.3))).rgb, f = rausch(q.xz.mul(17.3).add(q.y.mul(13.1))).rgb, h = sonne.mul(0.5).add(fuell.mul(0.42)).add(0.2);
    const V = normalize(cameraPosition.sub(p)), glanz = pow(max(dot(reflect(V.negate(), normalize(n.add(b.sub(0.5).mul(0.8)))), WELT.sonne), 0), 14);
    const roh = smoothstep(0.3, 0.62, w.y.add(b.g.sub(0.5).mul(0.3))); c.assign(mix(c, mix(C(PALETTE.fleisch[2]), C(PALETTE.fleisch[0]), b.r.mul(0.8)).mul(vec3(1.0, 0.62, 0.58)).mul(h).add(C(PALETTE.sonnlicht).mul(glanz.mul(0.4))), roh));
    const s = w.x.sub(a.r.mul(0.56).add(b.g.mul(0.3)).add(f.b.mul(0.3)).sub(0.11)), da = smoothstep(0, 0.07, s).mul(smoothstep(0.02, 0.1, w.x));
    c.assign(mix(c, mix(C(PALETTE.blut[2]), C(PALETTE.blut[1]), smoothstep(0.02, 0.3, s).mul(0.75).add(b.b.mul(0.35))).mul(vec3(1.0, 0.8, 0.8)).mul(h.min(0.85).mul(1.2)).add(C(PALETTE.sonnlicht).mul(glanz.mul(smoothstep(0.2, 0.5, s)).mul(0.04))), da.mul(o.rolle === 'stahl' ? 0.86 : 0.92).mul(roh.mul(0.7).oneMinus())));
  }
  // Blut an der Figur: Spritzer in der Ruhehaltung des Modells, sie bleiben also an Mantel und Klinge haften. Klingen bekommen mehr ab
  if (o.figur && o.ton) {
    const q = varying(positionGeometry), a = rausch(q.xy.mul(1.9).add(q.z.mul(1.3))).rgb, b = rausch(q.yz.mul(3.1).add(q.x.mul(2.3))).rgb, viel = o.rolle === 'stahl' ? 1.5 : o.rolle === 'haut' || o.rolle === 'auge' ? 0.7 : 1;
    const da = smoothstep(0, 0.05, a.g.mul(0.5).add(b.g.mul(0.42)).add(b.r.mul(0.2)).add(WELT.blutig.mul(0.62 * viel)).sub(1.02)).mul(smoothstep(0.02, 0.08, WELT.blutig)), h = sonne.mul(0.55).add(fuell.mul(0.4)).add(0.2);
    c.assign(mix(c, mix(C(PALETTE.blut[1]), C(PALETTE.blut[0]), a.r.mul(0.5)).mul(h).add(C(PALETTE.sonnlicht).mul(pow(max(dot(reflect(normalize(p.sub(cameraPosition)), n), WELT.sonne), 0), 18).mul(0.35))), da.mul(0.9)));
  }
  // Schmutz und Ausbleichen in zwei Größen
  if (!o.figur) {
    const q = select(abs(n.y).greaterThan(0.7), p.xz, vec2(p.x.mul(n.z).sub(p.z.mul(n.x)), p.y));
    const grob = rausch(q.mul(0.016)).r.sub(0.5), fein = rausch(q.mul(0.13)).b.sub(0.5).mul(clamp(float(0.7).div(pix), 0, 1));
    c.mulAssign(grob.mul(0.42).add(fein.mul(0.3)).add(1));
  }
  if (art) {
    c.mulAssign(mu.x.mul(0.8).add(1));
    c.assign(mix(c, S.mul(0.8), mu.y.mul(0.72)));
    c.mulAssign(mu.z.mul(0.2).add(1));
  }
  // Moos in den Ritzen, auf der Schattenseite und unten
  if (art === 'rinde' || art === 'ziegel' || art === 'mauer') { const [a, b, d] = PALETTE.moos, w = art === 'rinde' ? mu.w : smoothstep(0.55, 0.75, rausch(p.xz.add(p.y).mul(0.05)).a).mul(0.6); c.assign(mix(c, mix(mix(C(d), C(b), fuell), C(a), sonne.mul(0.8)).mul(mu.x.mul(0.6).add(1)), w.mul(float(1).sub(mu.y.mul(0.5))).mul(0.8))); }
  const hell = fuell.mul(0.75).add(sonne.mul(0.65)).add(0.12).toVar();
  if (art === 'rinde' && o.ton) naehte(c, p, n, pix, hell, t.a);
  else if (art === 'erde') erde(c, p, pix, hell);
  // Fleisch: Fasern, Adern, nasser Schein. Haut: Falten, Flecken, Nähte entlang der Kanten (ton.a)
  else if (art === 'fleisch') { const q = vec2(p.x.add(p.z.mul(0.7)), p.y), f = rausch(q.mul(vec2(0.42, 0.11))).rgb, g = rausch(q.mul(0.09)).rgb; c.mulAssign(f.g.mul(0.9).add(0.5)); c.assign(mix(c, S.mul(0.7), smoothstep(0.02, 0.005, abs(g.r.sub(0.5))).mul(0.7))); c.addAssign(schein(p, normalize(n.add(f.sub(0.5).mul(0.7))), float(1.5))); }
  else if (art === 'haut') { const q = vec2(p.x.add(p.z.mul(0.7)), p.y), f = rausch(q.mul(0.37)).rgb, g = rausch(q.mul(0.12).add(0.3)).rgb; c.mulAssign(f.g.mul(0.35).add(0.8)); c.assign(mix(c, C(PALETTE.blut[1]).mul(hell), smoothstep(0.56, 0.7, g.r.add(f.r.sub(0.5).mul(0.3))).mul(0.75))); c.assign(mix(c, C(PALETTE.fleisch[1]).mul(hell), smoothstep(0.05, 0.01, abs(g.b.sub(0.5))).mul(0.4))); }
  // abgestoßene Kanten: heller, wo das Holz blank liegt
  if (o.ton && !o.volk && art !== 'rinde') c.assign(mix(c, mix(M, L, fuell.mul(0.6).add(sonne.mul(0.4))), t.a.mul(0.42)));
  if (o.lampen !== false) {
    const w = float(0).toVar();
    Loop({ start: int(0), end: WELT.lampenZahl, type: 'int', condition: '<' }, ({ i }) => {
      const q = WELT.lampen.element(i), d = q.xyz.sub(p), e = length(d);
      const a = clamp(float(1).sub(e.div(q.w)), 0, 1).mul(dot(n, d.div(max(e, 0.01))).mul(0.62).add(0.38).max(0));
      w.assign(max(w, a));
    });
    c.addAssign(C(PALETTE.lampe[1]).mul(w.mul(w)).mul(dot(c, vec3(0.3, 0.6, 0.1)).add(0.12)).mul(o.figur ? 0.4 : 0.9));
  }
  if (art === 'nischen') nischen(c, p, n, pix, M, S);
  else if (art === 'stuben') stuben(c, p, n, pix, M, S);
  const V = normalize(cameraPosition.sub(p));
  if (art === 'blech') { const h = max(dot(normalize(V.add(WELT.sonne)), n), 0); c.addAssign(L.mul(pow(h, 24).mul(0.35).mul(sonne))); }
  // Gegenlicht: Kanten zur Sonne hin fangen einen weichen Schein, die Figur etwas mehr, damit sie sich vom Grund löst
  const r = float(1).sub(max(dot(n, V), 0)), gegen = max(dot(V.negate(), WELT.sonnenBild), 0);
  c.addAssign(C(PALETTE.sonnlicht).mul(pow(r, 3).mul(gegen).mul(himmel).mul(o.figur ? 0.3 : 0.14)));
  if (o.leucht) c.assign(max(c, M.mul(o.leucht * 0.7)));
  return o.dunst === false ? c : dunst(c, p);
}

export class Stoff extends T.NodeMaterial {
  constructor(o) {
    super();
    this.o = o; this.lights = true; this.fog = false; this.colorNode = vec4(1);
    if (o.beidseitig) this.side = T.DoubleSide;
  }
  customProgramCacheKey() { return super.customProgramCacheKey() + JSON.stringify(this.o); }
  setupLightingModel() { return new WeichLicht(this); }
}

const fertig = new Map();
// Material einer Rolle der Palette. o: figur (mehr Gegenlicht, kein Muster), ton (Geometrie bringt das Attribut „ton“ mit:
// Farbton und Kante), muster ('mauer' | 'ziegel' | 'blech' | 'bretter' | null), leucht (0 … 1 Mindesthelligkeit), lampen, dunst, beidseitig
export function toon(rolle, o = {}) {
  const voll = { rolle, ...o }; if (o.figur && o.muster === undefined) voll.muster = null;
  const k = JSON.stringify(voll);
  if (!fertig.has(k)) fertig.set(k, new Stoff(voll));
  return fertig.get(k);
}

// Leuchtende Fläche ohne Licht (Laternen, Anker, Gold): heller als 1 heißt, der Lichthof greift (nachbild.js)
export function glut(farbe, kraft = 1.5, { dunstAn = true } = {}) {
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false;
  const c = C(farbe).mul(kraft);
  m.colorNode = vec4(dunstAn ? dunst(c, positionWorld) : c, 1);
  return m;
}
