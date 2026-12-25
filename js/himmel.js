// Himmel: blasser Morgen hinter Dunst, ziehende Wolkenschleier, die Sonne als heller Fleck. Farben nur aus farben.js.
import * as T from 'drei';
import { PALETTE } from './farben.js?v=r0.1';
import { rauschKarte } from './rauschbild.js?v=r0.1';
import { WELT, himmelGrund } from './stoffe.js?v=r0.1';

const { Fn, cameraPosition, color, dot, max, mix, normalize, positionWorld, pow, smoothstep, texture, vec2, vec3, vec4 } = T.TSL;
const C = h => color(h), rausch = uvN => texture(rauschKarte(), uvN);

function himmelFarbe(d) {
  const y = d.y, c = himmelGrund(d).toVar(), m = max(dot(d, WELT.sonnenBild), 0);
  const q = d.xz.div(max(y, 0).add(0.2)).mul(0.05).add(vec2(WELT.zeit.mul(0.0005), 0)), wolke = rausch(q).r.mul(0.65).add(rausch(q.mul(2.7).add(0.37)).g.mul(0.35));
  const deck = smoothstep(0.36, 0.72, wolke).mul(smoothstep(0.03, 0.3, y));
  c.assign(mix(c, mix(C(PALETTE.wolke[2]), C(PALETTE.wolke[0]), smoothstep(0.75, 0.4, wolke).add(pow(m, 4).mul(0.5)).clamp()), deck.mul(0.42)));
  c.addAssign(C(PALETTE.sonne).mul(smoothstep(0.9965, 0.9992, m).mul(0.55).add(pow(m, 220).mul(0.4))));   // die Scheibe, vom Dunst verwischt
  return c;
}

export function himmelBauen(szene) {
  const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.side = T.BackSide; m.depthWrite = false; m.depthTest = false;
  m.colorNode = Fn(() => vec4(himmelFarbe(normalize(positionWorld.sub(cameraPosition))), 1))();
  const kuppel = new T.Mesh(new T.SphereGeometry(1000, 32, 20), m);
  kuppel.frustumCulled = false; kuppel.renderOrder = -10;
  szene.add(kuppel);
  return kuppel;
}
