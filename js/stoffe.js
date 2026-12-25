// Stoffe (v0.10): das Toon-Material des Spiels als Knoten-Material mit eigenem Licht-Modell (Stil-Blatt 2 und 3).
// - Genau die drei harten Stufen aus der Palette (Licht, Mitte, Schatten), dazu im Schatten eine ruhige Abstufung nach der
//   Lage der Fläche, damit Formen auch auf der Nachtseite lesbar bleiben.
// - Muster als Farbfläche, nicht als Foto: Mauer mit Fugen, die nur stellenweise frei liegt, Dachziegel, Blech mit Nieten,
//   Bretter, Steinplatten mit nassen Stellen, in denen sich der Himmel spiegelt.
// - Weltschatten kommt aus einer einmal gerechneten Karte (grafik.js), die Figur hat ihre eigene, scharfe.
// - Laternen: die nächsten acht werfen warmes Licht in harten Ringen.
// - Dunst: nach unten tief blauviolett (Höhe = Klarheit), in die Ferne die Himmelsfarbe der Blickrichtung.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=v0.17';
import { rauschKarte } from './rauschbild.js?v=v0.17';

const { Fn, If, Loop, abs, attribute, cameraPosition, clamp, color, dFdx, dFdy, dot, exp, float, floor, fract, int, length, max, min, mix, mod, normalView, normalWorld, normalize, positionWorld, positionGeometry, pow, reflect, select, sign, smoothstep, step, texture, uniform, uniformArray, uv, varying, vec2, vec3, vec4, cross, normalWorldGeometry } = T.TSL;

export const LAMPEN_MAX = 8;
// Licht kommt etwas steiler, als der Mond am Himmel steht: so bleibt er im Bild und die Dächer bekommen trotzdem Licht
const mondRichtung = new T.Vector3(-0.33, 0.62, -0.70).normalize();
const mondBild = new T.Vector3(-0.193, 0.40, -0.896).normalize();
// Gemeinsame Werte aller Stoffe, start.js führt Zeit und Laternen nach
export const WELT = {
  zeit: uniform(0),
  mond: uniform(mondRichtung), mondBild: uniform(mondBild),
  dunstOben: uniform(27), dunstUnten: uniform(-9),
  weite: uniform(560),
  lampen: uniformArray(Array.from({ length: LAMPEN_MAX }, () => new T.Vector4(0, -9999, 0, 1)), 'vec4'),
  lampenZahl: uniform(LAMPEN_MAX, 'int'),
  nass: uniform(1),
  wach: uniform(0), wachAlt: uniform(0), welle: uniform(new T.Vector4(0, 0, 0, 9999)),   // Stadtlicht (stadtlicht.js)
};
export const MOND = mondRichtung;

const C = h => color(h);
const rausch = (uvN) => texture(rauschKarte(), uvN);

export const zufall2 = Fn(([p]) => {
  const q = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar();
  q.addAssign(dot(q, q.yzx.add(33.33)));
  return fract(q.x.add(q.y).mul(q.z));
}).setLayout({ name: 'vlZufall2', type: 'float', inputs: [{ name: 'p', type: 'vec2' }] });

// ---------- Himmel ohne Sterne und Wolken: Verlauf, Mondschein, Stadtdunst am Horizont (für Kuppel, Dunst und Spiegelung) ----------
export const himmelGrund = Fn(([d]) => {
  const y = d.y, m = max(dot(d, WELT.mondBild), 0);
  const c = mix(C(PALETTE.himmel[2]), C(PALETTE.himmel[1]), smoothstep(0.0, 0.26, y)).toVar();
  c.assign(mix(c, C(PALETTE.himmel[0]), smoothstep(0.2, 0.78, y)));
  c.addAssign(C('#8C6FA8').mul(exp(abs(y.sub(0.015)).mul(-16)).mul(0.16)));      // Stadtdunst am Horizont
  c.addAssign(C(PALETTE.mondlicht).mul(pow(m, 5).mul(0.07).add(pow(m, 40).mul(0.12))));
  return mix(C(PALETTE.tiefe[1]), c, smoothstep(-0.16, 0.0, y));
});

// Dunst über eine fertige Farbe legen (p Weltpunkt)
export const dunst = Fn(([farbe, p]) => {
  const v = p.sub(cameraPosition), l = length(v), d = v.div(max(l, 0.001));
  const c = farbe.toVar();
  // Tiefe: unter den Dächern zieht der Dunst zu, aus der Nähe bleibt es klar
  const h = smoothstep(WELT.dunstOben, WELT.dunstUnten, p.y).mul(smoothstep(6, 70, l));
  const tief = mix(C('#343A74'), C('#20244F'), smoothstep(10, -14, p.y));
  c.assign(mix(c, tief, h.mul(0.86)));
  const f = float(1).sub(exp(pow(l.div(WELT.weite), 1.35).negate()));
  c.assign(mix(c, himmelGrund(vec3(d.x, max(d.y, 0.0).mul(0.75).add(0.012), d.z)), f));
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
  const moos = smoothstep(0.52, 0.55, rausch(vec2(q.x.mul(0.03).add(0.4), q.y.mul(0.03))).a.add(smoothstep(14, 0, q.y).mul(0.12)));
  return vec4(k.sub(0.5).mul(0.3).mul(fern), max(riss, bruch).mul(0.95), linie(abs(d.sub(breit.add(0.06))), float(0.022), pix).mul(step(0.45, k)).mul(0.8), moos);
});

const MUSTER = { stein: 'mauer', stein2: 'mauer', stein3: 'mauer', dach: 'ziegel', schiefer: 'ziegel', metall: 'blech', eisen: 'blech', holz: 'bretter' };

// ---------- Licht-Modell ----------
class ToonLicht extends T.LightingModel {
  constructor(stoff) { super(); this.s = stoff; }
  start(builder) {
    this.k = float(0).toVar('vlMond'); this.fig = float(1).toVar('vlFigur');
    super.start(builder);
  }
  // lightColor ist Lichtfarbe × Schatten; die Lichter sind weiß, darum reicht der Rotkanal
  direct({ lightDirection, lightColor, lightNode }) {
    if (lightNode.light.userData.nurFigur) { if (!this.s.o.figur) this.fig.mulAssign(lightColor.r); }
    else this.k.addAssign(dot(normalView, lightDirection).clamp().mul(lightColor.r));
  }
  finish(builder) { builder.context.outgoingLight.assign(faerben(this.s.o, this.k.mul(this.fig))); }
}

// aus dem Mondlicht-Anteil k die fertige Farbe
function faerben(o, k0) {
  const [l, m, s] = PALETTE[o.rolle];
  // Mondlicht bleibt Nachtlicht: die helle Stufe etwas zurückgenommen und kühler (Figur behält ihre volle Farbe)
  const M = C(m), S = C(s), L = o.figur ? C(l) : mix(M, C(l), 0.64).mul(vec3(0.92, 0.97, 1.06));
  const p = positionWorld, n = normalWorld;
  const pix = max(length(dFdx(p)), length(dFdy(p))).toVar();
  const t = o.ton ? varying(attribute('ton', 'vec4')) : vec4(0.5, 0.5, 0.5, 0);
  const mu = vec4(0).toVar();
  const art = o.muster === undefined ? MUSTER[o.rolle] : o.muster;
  if (art === 'mauer') mu.assign(select(n.y.greaterThan(0.75), platten(p, n, pix), mauer(p, n, pix)));
  else if (art === 'ziegel') mu.assign(ziegel(p, n, pix));
  else if (art === 'blech') mu.assign(blech(p, n, pix));
  else if (art === 'bretter') mu.assign(bretter(p, n, pix));
  else if (art === 'rinde') { mu.assign(rinde(pix)); }
  const k = k0.add(rausch(p.xz.add(p.y).mul(0.21)).b.sub(0.5).mul(o.figur ? 0 : 0.05)).toVar();
  const hell = smoothstep(0.585, 0.605, k), mitte = smoothstep(0.075, 0.095, k);
  // Schattenseite: oben etwas heller (Himmel), zur Mondseite hin eine Spur, unten am dunkelsten
  const seite = dot(n, normalize(vec3(WELT.mond.x, 0, WELT.mond.z)));
  const Sx = mix(S, M, step(0.7, n.y).mul(0.3).add(step(0.15, seite).mul(0.13)).add(0.05)).mul(float(1).sub(step(n.y, -0.5).mul(0.25)));
  const c = mix(mix(Sx, M, mitte), L, hell).toVar();
  if (o.ton) c.mulAssign(t.rgb.mul(2));
  // Dächer und Böden etwas dunkler als die Wände im Mondlicht: Figur, Gold und Laternen heben sich ab
  if (art === 'mauer') c.mulAssign(mix(vec3(1), vec3(0.76, 0.77, 0.84), step(0.75, n.y)));
  // Muster
  if (art) {
    c.mulAssign(mu.x.add(1));
    c.assign(mix(c, mix(S, c, 0.35), mu.y));
    c.assign(mix(c, mix(M, L, mitte.mul(0.7).add(0.1)), mu.z.mul(mitte.mul(0.45).add(0.12))));
  }
  if (art === 'rinde') { const [a, b, d] = PALETTE.laub; c.assign(mix(c, mix(mix(C(d), C(b), 0.3), mix(C(b), C(a), hell.mul(0.6)), mitte).mul(mu.x.add(1)), mu.w.mul(float(1).sub(mu.y.mul(0.6))).mul(0.85))); }
  // Fasen fangen Licht: helle Kante um jede Form
  if (o.ton) c.assign(mix(c, mix(mix(S, M, 0.62), mix(M, L, 0.85), mitte), t.a.mul(0.8)));
  // Laternen: warmes Licht in drei harten Ringen
  if (o.lampen !== false) {
    const w = float(0).toVar();
    Loop({ start: int(0), end: WELT.lampenZahl, type: 'int', condition: '<' }, ({ i }) => {
      const q = WELT.lampen.element(i), d = q.xyz.sub(p), e = length(d);
      const a = clamp(float(1).sub(e.div(q.w)), 0, 1).mul(dot(n, d.div(max(e, 0.01))).mul(0.62).add(0.38).max(0));
      w.assign(max(w, a));
    });
    w.addAssign(rausch(p.xz.add(p.y.mul(0.7)).mul(0.045)).r.sub(0.5).mul(0.10).mul(step(0.02, w)));
    // Laternenlicht nimmt dem Stein das Violett (Mischen gäbe Rosa) und färbt nach der Helligkeit der Fläche: außen Bernstein, innen hell
    const hellig = dot(c, vec3(0.2126, 0.7152, 0.0722)), stark = o.figur ? 0.16 : 1;
    const aussen = smoothstep(0.10, 0.108, w).mul(0.42 * stark), mittel = smoothstep(0.33, 0.338, w).mul(0.62 * stark), innen = smoothstep(0.6, 0.608, w).mul(0.5 * stark);
    const bernstein = C('#FFB765').mul(hellig.mul(1.55).add(0.03));
    c.assign(mix(c, bernstein, aussen));
    c.assign(mix(c, C('#FFBE6C').mul(hellig.mul(1.9).add(0.09)), mittel.mul(mu.y.mul(-0.5).add(1))));
    c.assign(mix(c, C('#FFD08A').mul(hellig.mul(1.8).add(0.16)), innen.mul(mu.y.mul(-0.5).add(1))));
  }
  const V = normalize(cameraPosition.sub(p));
  // Nasse Stellen: der Himmel spiegelt sich, hart begrenzt
  if (art === 'mauer') {
    const R = reflect(V.negate(), vec3(0, 1, 0)), sp = max(dot(R, WELT.mondBild), 0);
    const nassF = himmelGrund(vec3(R.x, R.y.mul(0.8).add(0.03), R.z)).mul(1.15).add(C(PALETTE.mondlicht).mul(smoothstep(0.984, 0.99, sp).mul(mitte).mul(0.6)));
    c.assign(mix(c, mix(nassF, c, 0.22), mu.w.mul(step(0.75, n.y)).mul(WELT.nass)));
  }
  // Metall: ein harter Glanzfleck
  if (art === 'blech') {
    const h = max(dot(normalize(V.add(WELT.mond)), n), 0);
    c.addAssign(L.mul(smoothstep(0.93, 0.945, h).mul(0.5).mul(mitte)));
  }
  if (o.figur) {
    // Kantenlicht: ringsum schmal in der hellen Stufe, zum Mond hin kräftig, damit die Figur vor jedem Hintergrund steht
    const r = float(1).sub(max(dot(n, V), 0)), zumMond = dot(n, WELT.mond).mul(0.5).add(0.5);
    c.assign(mix(c, L, smoothstep(0.62, 0.66, r).mul(0.55)));
    c.assign(mix(c, C(PALETTE.mond), smoothstep(0.7, 0.74, r).mul(smoothstep(0.42, 0.5, zumMond)).mul(0.75)));
  }
  if (o.fassade) fassade(c, n, pix, mitte, L, M);
  if (o.leucht) c.assign(max(c, M.mul(o.leucht)));
  return o.dunst === false ? c : dunst(c, p);
}

export class Stoff extends T.NodeMaterial {
  constructor(o) {
    super();
    this.o = o; this.lights = true; this.fog = false; this.colorNode = vec4(1);
    if (o.beidseitig) this.side = T.DoubleSide;
  }
  customProgramCacheKey() { return super.customProgramCacheKey() + JSON.stringify(this.o); }
  setupLightingModel() { return new ToonLicht(this); }
}

const fertig = new Map();
// Toon-Material einer Rolle der Palette. o: figur (Kantenlicht, kein Muster), ton (Geometrie bringt das Attribut „ton“ mit:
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

// ---------- Fenster: Blick in ein Zimmer ohne Geometrie dahinter ----------
// q Lage auf der Scheibe (m), w/h Breite und Höhe, z Zufall 0 … 1, an 0/1, n Wandnormale; gibt die Farbe ohne Dunst
function zimmer(q, w, h0, z, an, n) {
  const t = vec3(n.z, 0, n.x.negate()), V = normalize(positionWorld.sub(cameraPosition));
  const d = vec3(dot(V, t), V.y, max(dot(V, n).negate(), 0.02));   // Blick ins Zimmer, z = Tiefe
  const hb = w.mul(0.5).add(0.55), hh = h0.mul(0.5).add(0.35), tiefe = float(2.4);
  // Strahl gegen Rückwand, Seitenwände, Decke und Boden
  const tz = tiefe.div(d.z), tx = sign(d.x).mul(hb).sub(q.x).div(select(abs(d.x).lessThan(0.0001), float(0.0001), d.x)), ty = sign(d.y).mul(hh).sub(q.y).div(select(abs(d.y).lessThan(0.0001), float(0.0001), d.y));
  const tt = min(tz, min(tx, ty)), h = vec3(q, 0).add(d.mul(tt));
  const warm = mix(C(PALETTE.fensterAn[0]), C('#F6B877'), step(0.45, fract(z.mul(7.7)))).toVar();
  warm.assign(mix(warm, C('#C9B8E8'), step(0.9, fract(z.mul(13.3)))));
  const rueck = tz.lessThan(tx).and(tz.lessThan(ty));
  const c = select(rueck, warm, select(ty.lessThan(tx), select(d.y.greaterThan(0), warm.mul(1.08), warm.mul(C('#A8705A'))), warm.mul(C('#D9A884')))).toVar();
  // Rückwand: Tür, Regal oder Bild als dunklere Fläche
  const w1 = fract(z.mul(31.7)).sub(0.5).mul(1.1), moebel = step(abs(h.x.sub(w1)), fract(z.mul(5.1)).mul(0.3).add(0.22)).mul(step(h.y, fract(z.mul(3.3)).mul(0.9).sub(0.25)));
  c.assign(select(rueck, mix(c, warm.mul(C('#9A6A66')), moebel), c));
  // Hängelampe auf halber Tiefe
  const tl = float(1.1).div(d.z), hl = vec2(q.x.add(d.x.mul(tl)), q.y.add(d.y.mul(tl)));
  const lampe = length(hl.sub(vec2(w1.mul(-0.5), hh.sub(0.62))).mul(vec2(1, 1.5)));
  c.assign(mix(c, vec3(1.25, 1.12, 0.86), step(lampe, 0.17).mul(step(tl, tt))));
  c.addAssign(warm.mul(smoothstep(0.75, 0.15, lampe).mul(0.22)));
  // Jemand steht am Fenster (jedes neunte)
  const ti = float(0.7).div(d.z), hm = vec2(q.x.add(d.x.mul(ti)).add(w1.mul(0.6)), q.y.add(d.y.mul(ti)).add(hh));
  const person = max(step(length(hm.sub(vec2(0, 1.5)).mul(vec2(1.15, 1))), 0.15), step(length(hm.sub(vec2(0, 0.72)).mul(vec2(2.3, 1))), 0.66));
  c.assign(mix(c, C('#4A2E46'), person.mul(step(0.89, fract(z.mul(17.9)))).mul(step(ti, tt))));
  const pix = max(length(dFdx(positionWorld)), length(dFdy(positionWorld)));
  // Vorhänge an der Scheibe (Falten nur aus der Nähe, sonst flimmern sie)
  const vor = step(w.mul(0.5).sub(fract(z.mul(23.1)).mul(0.34).mul(w)), abs(q.x)).mul(step(0.35, fract(z.mul(11.9))));
  c.assign(mix(c, warm.mul(mix(vec3(0.78, 0.5, 0.42), vec3(0.62, 0.38, 0.36), mix(float(0.5), step(0.5, fract(q.x.mul(7))), smoothstep(0.07, 0.03, pix)))), vor.mul(0.8)));
  c.mulAssign(fract(z.mul(41.3)).mul(0.45).add(0.8));
  // dunkle Scheibe: Himmel in schrägen harten Streifen
  const R = reflect(V, n), glas = mix(C(PALETTE.fensterAus), himmelGrund(vec3(R.x, abs(R.y).mul(0.7).add(0.06), R.z)), 0.42).toVar();
  const streif = fract(q.x.mul(0.55).add(q.y.mul(0.4)).add(z.mul(9)).add(dot(V, t).mul(0.6)));
  glas.assign(mix(glas, C(PALETTE.himmel[2]), step(0.62, streif).mul(step(streif, 0.8)).mul(0.38)));
  // Sprossen
  const sp = min(abs(q.x), abs(q.y.sub(h0.mul(0.16)))), innen = mix(glas, c, an);
  innen.assign(mix(innen, mix(C(PALETTE.fensterAus), C(PALETTE.holz[2]), 0.5), float(1).sub(smoothstep(0.03, float(0.03).add(pix), sp))));
  return innen;
}
// Stadtlicht: Anteil der geweckten Fenster an dieser Stelle (hinter der Welle der neue, davor der alte) und Glanz an der Wellenfront
const wachHier = p => mix(WELT.wachAlt, WELT.wach, step(length(p.sub(WELT.welle.xyz)), WELT.welle.w));
const wellenGlanz = p => smoothstep(9, 0, abs(length(p.sub(WELT.welle.xyz)).sub(WELT.welle.w))).mul(exp(WELT.welle.w.div(-120))).mul(0.8).add(1);
// Instanz-Attribut fd = (Zufall, an, Breite, Höhe). Lokale Fläche: Ebene 1 × 1, nach +z schauend.
export function fensterStoff() {
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false;
  m.colorNode = Fn(() => { const fd = varying(attribute('fd', 'vec4')); const an = max(fd.y, step(fract(fd.x.mul(57.31)).add(0.004), wachHier(positionWorld).pow(0.8).mul(0.85)));
    return vec4(dunst(zimmer(varying(positionGeometry.xy).mul(fd.zw), fd.z, fd.w, fd.x, an, normalWorldGeometry).mul(mix(float(1), wellenGlanz(positionWorld), an)), positionWorld), 1); })();
  return m;
}
// Hochhaus-Fassade (o.fassade): Fensterraster auf der Wand, aus der Nähe Zimmer, aus der Ferne Lichtpunkte.
// Attribut „wand“ = (Abstand von der Wandmitte, Höhe, halbe Wandbreite, Kennzahl des Hauses 0 … 999), alles in Metern
const RASTER_B = 2.9, RASTER_H = 3.7, BAND = 7;
function fassade(c, n, pix, mitte, L, M) {
  const w = varying(attribute('wand', 'vec4')), id = floor(w.w.add(0.5)), zahl = floor(w.z.mul(2).sub(1.8).div(RASTER_B)), cu = w.x.div(RASTER_B).add(zahl.mul(0.5)), fv = w.y.div(RASTER_H);
  const z = vec2(floor(cu), floor(fv)), q = vec2(fract(cu).sub(0.5).mul(RASTER_B), fract(fv).sub(0.5).mul(RASTER_H));
  const band = step(mod(z.y.add(0.5), BAND), 1), wandF = step(abs(n.y), 0.3), da = step(0, cu).mul(step(cu, zahl)).mul(float(1).sub(band)).mul(wandF).toVar();
  const h = zufall2(z.add(id.mul(7.13).add(3.1))), an = step(0.66, h).mul(step(0.22, zufall2(vec2(z.y, id.mul(3.37).add(1.7)))));
  const BW = float(1.75), BH = float(2.45), kante = max(abs(q.x).sub(BW.mul(0.5)), abs(q.y).sub(BH.mul(0.5))), scheibe = step(kante, 0).mul(da);
  const nah = smoothstep(1.4, 0.7, pix);   // darüber verschwimmt das Raster zu Lichtpunkten
  // Pfeiler zwischen den Fenstern stehen vor, Rahmen und Brüstung setzen sich ab
  c.mulAssign(mix(1, mix(float(0.86), float(1.07), step(BW.mul(0.5).add(0.22), abs(q.x))), da.mul(nah)));
  c.assign(mix(c, mix(M, L, mitte.mul(0.8).add(0.1)), step(kante, 0.13).mul(step(0, kante)).mul(da).mul(nah).mul(0.6)));
  c.assign(mix(c, mix(M, L, mitte.mul(0.6)), band.mul(wandF).mul(0.35)));
  const licht = mix(C(PALETTE.fensterAn[0]), C(PALETTE.fensterAn[1]), fract(h.mul(77))).toVar();
  const fern = mix(mix(c, C(PALETTE.fensterAus), da.mul(0.34)), licht, an.mul(da).mul(0.36)).toVar(), glas = mix(C(PALETTE.fensterAus), licht, an).toVar();
  If(scheibe.greaterThan(0.5).and(pix.lessThan(0.45)), () => { glas.assign(mix(glas, zimmer(q, BW, BH, h, an, n), smoothstep(0.45, 0.25, pix))); });
  fern.assign(mix(fern, mix(c, glas, scheibe), nah));
  c.assign(fern);
}

// ---------- Ferne Türme: Fenster als Farbfeld, ohne Geometrie ----------
export function ferneStoff(rolle = 'stein') {
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false;
  const [l, mi, s] = PALETTE[rolle];
  m.colorNode = Fn(() => {
    const p = positionWorld, n = normalWorldGeometry, t = varying(attribute('ton', 'vec4'));
    const k = dot(n, WELT.mond);
    const c = mix(mix(C(s), C(mi), 0.12), mix(C(mi), C(l), 0.25), smoothstep(0.2, 0.25, k)).mul(t.rgb.mul(2)).toVar();
    const u = p.x.mul(n.z.negate()).add(p.z.mul(n.x)).div(2.9), v = p.y.div(3.7);
    const pix = max(length(dFdx(p)), length(dFdy(p)));
    const z = floor(vec2(u, v)), f = fract(vec2(u, v)), haus = floor(t.a.mul(255).add(0.5)), h = zufall2(z.add(haus.mul(3.83)));
    const auf = step(abs(n.y), 0.3), da = step(0.28, f.x).mul(step(f.x, 0.72)).mul(step(0.24, f.y)).mul(step(f.y, 0.78));
    const an = step(float(0.7).sub(wachHier(p).mul(0.26)), h).mul(step(0.25, zufall2(vec2(z.y, haus.mul(1.22)))));
    const nah = smoothstep(2.0, 0.7, pix);
    c.assign(mix(c, C(PALETTE.fensterAus), da.mul(auf).mul(nah).mul(0.55)));
    // weit weg wird aus dem Fenster ein weicher Lichtpunkt
    c.assign(mix(c, mix(C(PALETTE.fensterAn[0]), C(PALETTE.fensterAn[1]), fract(h.mul(77))).mul(1.15), mix(an.mul(0.3), da.mul(an), nah).mul(auf)));
    return vec4(dunst(c, p), 1);
  })();
  return m;
}
