// Zifferblatt des Glockenturms (v0.10): leuchtende Scheibe mit zwölf Strichen und Zeigern, die die echte Uhrzeit zeigen
import * as T from 'drei';
import { PALETTE } from './farben.js?v=v0.10';
import { dunst } from './stoffe.js?v=v0.10';

const { Fn, PI2, abs, atan, color, dFdx, dFdy, float, fract, length, max, mix, min, positionWorld, smoothstep, step, uniform, uv, vec2, vec4 } = T.TSL;

let stoff = null;
function blatt() {
  if (stoff) return stoff;
  const m = stoff = new T.NodeMaterial(); m.lights = false; m.fog = false;
  const d = new Date(), wMin = d.getMinutes() / 60, wStd = ((d.getHours() % 12) + wMin) / 12;
  const zeiger = (q, w, l, b0, b1) => { const a = w * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), lang = q.x.mul(s).add(q.y.mul(c)), quer = abs(q.x.mul(c).sub(q.y.mul(s))); return step(quer, mix(float(b0), float(b1), lang.div(l))).mul(step(-0.16, lang)).mul(step(lang, l)); };
  m.colorNode = Fn(() => {
    const q = uv().sub(0.5).mul(2), r = length(q), w = atan(q.x, q.y).div(PI2).add(1);
    const an = color(PALETTE.lampe[0]), dunkel = color('#3A2440');
    const c = mix(an.mul(1.12), color(PALETTE.lampe[1]).mul(1.02), smoothstep(0.5, 1.0, r)).toVar();
    const f12 = abs(fract(w.mul(12).add(0.5)).sub(0.5)).div(12).mul(PI2).mul(r), f60 = abs(fract(w.mul(60).add(0.5)).sub(0.5)).div(60).mul(PI2).mul(r);
    const stark = step(abs(fract(w.mul(4).add(0.5)).sub(0.5)), 0.05);
    const striche = step(f12, mix(float(0.022), float(0.038), stark)).mul(step(0.64, r)).mul(step(r, 0.88)).add(step(f60, 0.007).mul(step(0.82, r)).mul(step(r, 0.88)));
    const ringe = step(abs(r.sub(0.93)), 0.018).add(step(abs(r.sub(0.56)), 0.009)).add(step(abs(r.sub(0.17)), 0.012));
    const speichen = step(f12, 0.008).mul(step(0.17, r)).mul(step(r, 0.56)).mul(0.45);
    const z = max(zeiger(q, wStd, 0.5, 0.05, 0.018), zeiger(q, wMin, 0.8, 0.036, 0.012));
    c.assign(mix(c, dunkel, min(striche.add(ringe).add(speichen).mul(0.86), 1)));
    c.assign(mix(c, color('#1C1030'), max(z, step(r, 0.07))));
    return vec4(dunst(c, positionWorld), 1);
  })();
  return m;
}

// p = Mitte auf der Wand, (nx, nz) Normale, r Radius; dazu Steinring mit zwölf Kugeln und ein Lichthof
export function uhrBauen(gruppe, bau, M, lichter, p, nx, nz, r) {
  const dreh = Math.atan2(nx, nz), g = new T.CircleGeometry(r * 0.985, 48), n = new T.Mesh(g, blatt());
  n.position.copy(p).addScaledVector(new T.Vector3(nx, 0, nz), 0.12); n.rotation.y = dreh; gruppe.add(n);
  const m = new T.Matrix4().makeRotationY(dreh).setPosition(p.x, p.y, p.z), N = 36, hell = [0.62, 0.6, 0.58];
  const P = (i, R, z) => { const w = i / N * Math.PI * 2; return [Math.cos(w) * R, Math.sin(w) * R, z]; };
  for (let i = 0; i < N; i++) {
    const a = i, b = i + 1;
    bau.flaeche(M.stein, [P(a, r * 0.97, 0.34), P(a, r * 1.1, 0.42), P(b, r * 1.1, 0.42), P(b, r * 0.97, 0.34)], hell, 0.35, m);
    bau.flaeche(M.stein, [P(a, r * 1.1, 0.42), P(a, r * 1.16, 0), P(b, r * 1.16, 0), P(b, r * 1.1, 0.42)], hell, 0, m);
    bau.flaeche(M.stein, [P(a, r * 0.97, 0), P(a, r * 0.97, 0.34), P(b, r * 0.97, 0.34), P(b, r * 0.97, 0)], hell, 0, m);
  }
  for (let i = 0; i < 12; i++) { const w = i / 12 * Math.PI * 2; bau.quader(M.metall, new T.Matrix4().makeRotationZ(w).setPosition(Math.cos(w) * r * 1.05, Math.sin(w) * r * 1.05, 0.44).premultiply(m), 0.17, 0.17, 0.1, { ohne: '-z', fase: 0.05, ton: [0.6, 0.55, 0.42] }); }
  lichter.laterne(p.clone().addScaledVector(new T.Vector3(nx, 0, nz), 1.6), 9, 0.01);
  lichter.schein(p.clone().addScaledVector(new T.Vector3(nx, 0, nz), 0.5), r * 2.6, PALETTE.lampe[1], 0.34);
}
