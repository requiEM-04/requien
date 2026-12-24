// Nachbild (v0.10): was erst auf dem fertigen Bild geschieht. Auf „leicht“ ganz aus.
// - Umrisslinie: eine feine dunkle Linie um Silhouetten naher Dinge (Figur, Geländer, Dächer bis etwa 45 m), gefunden über
//   den Sprung in der Tiefe. 1/Tiefe ist auf ebenen Flächen linear, darum gibt es auf schrägen Dächern keine falschen Linien.
// - Leuchten: nur was heller als 1 ist (Laternen, Anker, Gold, Mond) bekommt einen kleinen Schein, die Flächen bleiben hart.
// - Tempo: der äußere Bildrand zieht strahlenförmig, die Mitte bleibt scharf (ersetzt die Unschärfe über CSS).
// - Randabdunklung und etwas mehr Kontrast.
import * as T from 'drei';
import { bloom } from '../vendor/gpu/bloom.js?v=v0.13';

const { Fn, dot, float, length, max, mix, pass, perspectiveDepthToViewZ, screenSize, screenUV, smoothstep, uniform, vec2, vec3, vec4 } = T.TSL;

export class Nachbild {
  constructor(grafik) {
    this.g = grafik; this.pipeline = null;
    this.U = { tempo: uniform(0), nah: uniform(0.08), fern: uniform(1700), dicke: uniform(1), stoss: uniform(0) };
    this.stufeSetzen(grafik.stufe);
  }

  bauen() {
    if (this.pipeline) return;
    const U = this.U, p = new T.RenderPipeline(this.g.r), szene = this.szenePass = pass(this.g.szene, this.g.kamera);
    const bild = szene.getTextureNode('output'), tiefe = szene.getTextureNode('depth');
    const fern = u => perspectiveDepthToViewZ(tiefe.sample(u).r, U.nah, U.fern).negate();
    // Leuchten auf dem unveränderten Bild
    this.glanz = bloom(bild, 0.34, 0.25, 0.98);
    p.outputNode = Fn(() => {
      const u = screenUV, seite = vec2(screenSize.x.div(screenSize.y), 1), m = u.sub(0.5), r = length(m.mul(seite));
      // Tempo-Zug: sechs Proben zur Mitte hin, Weite wächst nach außen
      const zug = m.mul(U.tempo.mul(0.075)).mul(smoothstep(0.34, 0.95, r)), c = bild.sample(u).rgb.toVar();
      const kante = float(0).toVar();
      const z0 = fern(u).toVar(), px = vec2(1).div(screenSize).mul(U.dicke);
      const i0 = float(1).div(z0);
      const s = (x, y) => float(1).div(fern(u.add(px.mul(vec2(x, y)))));
      // zweite Ableitung von 1/z: negativ, wo dieser Bildpunkt vor seinen Nachbarn liegt (Silhouette)
      const ex = s(-1, 0).add(s(1, 0)).sub(i0.mul(2)), ey = s(0, -1).add(s(0, 1)).sub(i0.mul(2));
      const e = max(ex.negate(), ey.negate()).mul(z0);
      kante.assign(smoothstep(0.05, 0.13, e).mul(smoothstep(52, 16, z0)));
      c.assign(mix(c, c.mul(vec3(0.16, 0.15, 0.30)), kante.mul(0.8)));
      const w = vec3(0).toVar();
      for (let i = 1; i <= 5; i++) w.addAssign(bild.sample(u.sub(zug.mul(i / 5))).rgb);
      const zieht = smoothstep(0.0, 0.004, length(zug));
      c.assign(mix(c, c.add(w).div(6), zieht));
      c.addAssign(this.glanz.rgb);
      // etwas mehr Kontrast und Farbe, Ränder dunkler
      const l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c.assign(max(mix(vec3(l), c, 1.08), vec3(0)));
      c.assign(mix(c, c.mul(vec3(0.42, 0.40, 0.58)), smoothstep(0.5, 1.12, r).mul(0.62)));
      return vec4(c, 1);
    })();
    this.pipeline = p;
  }

  stufeSetzen(stufe) { this.an = stufe !== 'leicht'; if (this.an) this.bauen(); }

  // Stoffe der Szene schon beim Laden übersetzen, passend zu dem Bildziel, in das nachher wirklich gezeichnet wird
  async uebersetzen() { try { await this.szenePass.compileAsync(this.g.r); } catch (e) { /* übersetzt dann beim ersten Bild */ } }

  // je Bild: Zug am Rand (0 … 1), Tiefenwerte der Kamera, Liniendicke nach Auflösung
  bild(tempo) {
    const U = this.U, k = this.g.kamera; U.tempo.value = tempo; U.nah.value = k.near; U.fern.value = k.far;
    U.dicke.value = Math.max(0.8, this.g.r.domElement.height / 1080) * 1.05;
  }

  render() {
    try { this.pipeline.render(); }
    catch (e) { console.warn('Nachbild aus', e); this.an = false; this.g.r.render(this.g.szene, this.g.kamera); }
  }
}
