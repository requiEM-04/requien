// Die große Glocke im Glockenturm: Wahrzeichen des Glockenhofs. Sie hängt still, bis das Viertel geweckt ist (halbe Splitter,
// funde.js). Dann schwingt sie, und mit jedem Schlag laufen zwei helle Ringe über die Dächer. Später läutet sie ab und zu von selbst.
import * as T from 'drei';
import { Bau, vieleck } from './baukasten.js?v=v0.16';
import { hoefeBauen } from './lichter.js?v=v0.16';
import { PALETTE } from './farben.js?v=v0.16';

const V = (x, y, z) => new T.Vector3(x, y, z), DAUER = 3.4, ZEIT = 2.6, WEIT = 95;   // s je Hin und Her, Lebensdauer und Reichweite der Ringe
export function glockeBauen(gruppe, M, { x, z, y = 70.6 }) {
  const { Fn, abs, color, float, length, mix, positionGeometry, smoothstep, uniform, varying, vec4 } = T.TSL;
  // Alles um die Achse im Joch gebaut (y = 0), damit sich die Gruppe einfach drehen lässt
  const dreh = new T.Group(), D = new Bau({ feld: 5000 }), ring = vieleck(20, 1), h = v => v - y; dreh.position.set(x, y, z); gruppe.add(dreh);
  D.turm(M.metall, 0, 0, ring, [[2.75, h(65.6)], [2.62, h(66.0)], [2.1, h(66.9)], [1.75, h(68.2)], [1.6, h(69.3)], [1.2, h(69.9)], [0.35, h(70.1)]], { ton: [0.62, 0.5, 0.36] });
  D.turm(M.metall, 0, 0, ring, [[2.86, h(65.5)], [2.86, h(65.8)]], { ton: [0.7, 0.56, 0.4] }); D.turm(M.metall, 0, 0, ring, [[1.84, h(68.0)], [1.8, h(68.25)]], { ton: [0.7, 0.56, 0.4] });
  D.balken(M.holz, V(-4.6, 0, 0), V(4.6, 0, 0), 0.7, 0.8);
  D.backen(dreh, { schatten: () => false });
  const kloeppel = new T.Group(), K = new Bau({ feld: 5000 }); dreh.add(kloeppel); kloeppel.position.y = h(69.4);
  K.balken(M.metall, V(0, 0, 0), V(0, -4.5, 0), 0.18); K.rund(M.metall, 0, 0, 0.2, 0.42, -4.3, -4.8, { seiten: 8 }); K.backen(kloeppel, { schatten: () => false });
  for (const g of [dreh, kloeppel]) for (const n of g.children) if (n.isMesh) { n.layers.disable(1); n.receiveShadow = false; }
  // Lichtkranz an der Spitze, erst wach zu sehen
  const hoefe = hoefeBauen(gruppe, [{ p: V(x, 67, z), r: 17, farbe: PALETTE.lampe[1], kraft: 0.22 }, ...Array.from({ length: 8 }, (_, i) => { const w = (i + 0.5) / 8 * Math.PI * 2; return { p: V(x + Math.sin(w) * 4.6, 78, z + Math.cos(w) * 4.6), r: 2.6, farbe: PALETTE.lampe[0], kraft: 0.9 }; })]);
  hoefe.visible = false;
  // Schallringe: flache Kreisringe, die nach außen laufen und verblassen
  const ringe = [0, 1].map(() => {
    const alter = uniform(9), g = new T.RingGeometry(0.972, 1, 96, 1); g.rotateX(-Math.PI / 2);
    const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.transparent = true; m.depthWrite = false; m.side = T.DoubleSide; m.blending = T.AdditiveBlending;
    const r = varying(length(positionGeometry.xz));
    m.colorNode = Fn(() => vec4(mix(color(PALETTE.lampe[1]), color(PALETTE.lampe[0]), smoothstep(0.98, 0.995, r)).mul(smoothstep(0.972, 0.995, r)).mul(smoothstep(0, 0.12, alter)).mul(float(1).sub(alter.min(1))).mul(0.5), 1))();
    const n = new T.Mesh(g, m); n.position.set(x, 66, z); n.frustumCulled = false; n.renderOrder = 4; n.visible = false; gruppe.add(n);
    return { n, alter, t: 9 };
  });
  let wach = false, laeutet = 0, t = 0, a = 0, naechste = 0, warte = 70, k = 0;
  return {
    beiSchlag: null, get brennt() { return wach; }, get winkel() { return dreh.rotation.x; },
    an(sofort) { wach = true; hoefe.visible = true; if (!sofort) this.laeuten(14); },
    laeuten(s) { laeutet = Math.max(laeutet, s); warte = 70 + Math.random() * 50; },
    bild(dt) {
      if (wach && !laeutet && (warte -= dt) <= 0) this.laeuten(7);
      laeutet = Math.max(0, laeutet - dt);
      if (laeutet || a > 0.004) {
        a += ((laeutet ? 0.42 : 0) - a) * Math.min(1, dt * (laeutet ? 0.9 : 0.5)); t += dt;
        const w = t / DAUER * Math.PI * 2; dreh.rotation.x = Math.sin(w) * a; kloeppel.rotation.x = -Math.sin(w - 0.7) * a * 0.55;
        // Schlag an jedem Umkehrpunkt, solange sie kräftig schwingt
        const n = Math.floor(t / DAUER * 2 + 0.5); if (n > naechste) { naechste = n; if (a > 0.16) { const R = ringe[k++ % 2]; R.t = 0; this.beiSchlag?.(Math.min(1, a / 0.4)); } }
      } else if (a) { a = 0; dreh.rotation.x = kloeppel.rotation.x = 0; }
      for (const R of ringe) { if (R.t < ZEIT) { R.t += dt; const u = Math.min(1, R.t / ZEIT), s = 5 + (WEIT - 5) * (1 - (1 - u) * (1 - u)); R.alter.value = u; R.n.scale.set(s, 1, s); } R.n.visible = R.t < ZEIT; }
    },
  };
}
