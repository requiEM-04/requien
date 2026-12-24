// Leben in der Luft (v0.10): Rauch aus den Schornsteinen in harten Tonstufen und Himmelslaternen, die weit draußen aufsteigen.
// Beides je ein Zeichenaufruf, bewegt wird im Vertex-Schritt nach WELT.zeit.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=v0.16';
import { WELT, dunst } from './stoffe.js?v=v0.16';

const { Fn, attribute, cameraProjectionMatrix, cameraViewMatrix, color, cos, exp, float, fract, length, mix, positionGeometry, sin, smoothstep, step, uniform, varying, vec2, vec3, vec4 } = T.TSL;

function flaechen(n, werte) {
  const g = new T.InstancedBufferGeometry(), e = new T.PlaneGeometry(2, 2);
  g.index = e.index; g.setAttribute('position', e.attributes.position); g.instanceCount = n;
  g.setAttribute('ort', new T.InstancedBufferAttribute(werte, 4));
  return g;
}

export function rauchBauen(gruppe, quellen, { je = 6 } = {}) {
  if (!quellen.length) return null;
  const n = quellen.length * je, w = new Float32Array(n * 4);
  quellen.forEach((q, i) => { for (let k = 0; k < je; k++) w.set([q.x, q.y, q.z, (k + (i * 0.37) % 1) / je], (i * je + k) * 4); });
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.transparent = true; m.depthWrite = false;
  const o = attribute('ort', 'vec4'), alter = fract(WELT.zeit.mul(0.055).add(o.w)), laune = o.w.mul(37).add(o.x);
  const p = o.xyz.add(vec3(alter.mul(alter).mul(3.4).add(sin(laune.add(alter.mul(5))).mul(0.35).mul(alter)), alter.mul(6.5), alter.mul(1.3).add(cos(laune.add(alter.mul(4))).mul(0.3).mul(alter))));
  const r = alter.pow(0.6).mul(1.25).add(0.2), dreh = laune.add(alter.mul(1.2));
  const e = vec2(positionGeometry.x.mul(cos(dreh)).sub(positionGeometry.y.mul(sin(dreh))), positionGeometry.x.mul(sin(dreh)).add(positionGeometry.y.mul(cos(dreh))));
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p, 1)).add(vec4(e.mul(r), 0, 0)));
  const a = varying(alter), q = varying(positionGeometry.xy), oben = varying(e.y), wp = varying(p);
  m.colorNode = Fn(() => {
    // drei Ballen je Fläche, unten dunkler
    const d = length(q.sub(vec2(-0.3, -0.12))).sub(0.5).min(length(q.sub(vec2(0.32, -0.05))).sub(0.44)).min(length(q.sub(vec2(0.02, 0.32))).sub(0.46));
    const c = mix(color('#3C4180'), color('#6A71AC'), step(0.02, oben.add(d.mul(0.5))));
    const weg = smoothstep(0.35, 1.0, a);
    return vec4(dunst(c, wp), step(d.add(weg.mul(0.34)), 0.0).mul(float(1).sub(weg)).mul(0.42).mul(smoothstep(0, 0.06, a)));
  })();
  const netz = new T.Mesh(flaechen(n, w), m); netz.frustumCulled = false; netz.renderOrder = 3; gruppe.add(netz);
  return netz;
}

export function himmelsLaternen(gruppe, { zahl = 70, innen = 130, aussen = 420, mitte = [0, 0], rundum = false, gross = 1, tempo = 1 } = {}) {
  const w = new Float32Array(zahl * 4); let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < zahl; i++) { const a = rundum ? rnd() * 6.283 : -1.9 + rnd() * 2.2 + (rnd() < 0.35 ? 3 : 0), d = innen + (rundum ? Math.sqrt(rnd()) : rnd()) * (aussen - innen); w.set([mitte[0] + Math.cos(a) * d, rnd() * 190, mitte[1] + Math.sin(a) * d, rnd()], i * 4); }
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.transparent = true; m.depthWrite = false; m.blending = T.AdditiveBlending;
  const kraft = uniform(rundum ? 0 : 1), o = attribute('ort', 'vec4'), hoehe = fract(o.y.add(WELT.zeit.mul(o.w.mul(0.5).add(0.6)).mul(tempo)).div(190)).mul(190);
  const p = vec3(o.x.add(sin(WELT.zeit.mul(0.07).add(o.w.mul(40))).mul(9)), hoehe.sub(6), o.z.add(cos(WELT.zeit.mul(0.06).add(o.w.mul(23))).mul(9)));
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p, 1)).add(vec4(positionGeometry.xy.mul(3.4 * (rundum ? 0.5 * gross : 1)), 0, 0)));
  const q = varying(positionGeometry.xy), h = varying(hoehe), z = varying(o.w), tief = varying(length(cameraViewMatrix.mul(vec4(p, 1)).xyz));
  m.colorNode = Fn(() => {
    // Papierlaterne: unten schmaler, heller Bauch; ringsum ein kleiner Hof
    const x = q.x.mul(4.2), y = q.y.mul(3.1), breite = mix(float(0.52), float(0.8), smoothstep(-0.9, 0.5, y)).mul(smoothstep(1.12, 0.8, y));
    const form = step(x.abs(), breite).mul(step(-0.95, y)).mul(step(y, 1.1));
    const c = mix(color(PALETTE.lampe[1]), color(PALETTE.lampe[0]), smoothstep(0.5, -0.8, y)).mul(form).add(color(PALETTE.lampe[1]).mul(exp(length(q).mul(-3.6)).mul(0.3)).mul(smoothstep(1, 0.7, length(q))));
    const an = smoothstep(0, 18, h).mul(smoothstep(190, 150, h)).mul(sin(WELT.zeit.mul(3).add(z.mul(90))).mul(0.06).add(0.94));
    return vec4(c.mul(an).mul(exp(tief.div(-420))).mul(0.95).mul(kraft), 1);
  })();
  const netz = new T.Mesh(flaechen(zahl, w), m); netz.frustumCulled = false; netz.renderOrder = 4; netz.userData.kraft = kraft; gruppe.add(netz);
  return netz;
}
