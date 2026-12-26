// Nachbild: was erst auf dem fertigen Bild geschieht. Auf „leicht“ ganz aus.
// - Leuchten: nur was heller als 1 ist (Laternen, Seile, Schwachstellen, die Sonne) bekommt einen kleinen Schein.
// - Tempo: der äußere Bildrand zieht strahlenförmig, die Mitte bleibt scharf.
// - Entwicklung wie Film: wenig Sättigung, weiche Schatten, dunkle Ränder, feines Korn (verhindert auch Streifen im Dunst).
import * as T from 'drei';
import { bloom } from '../vendor/gpu/bloom.js?v=r0.2';

const { Fn, dot, float, fract, length, max, min, mix, pass, screenCoordinate, screenSize, screenUV, sin, smoothstep, uniform, vec2, vec3, vec4 } = T.TSL;

export class Nachbild {
  constructor(grafik) {
    this.g = grafik; this.pipeline = null;
    this.U = { tempo: uniform(0), korn: uniform(0) };
    this.stufeSetzen(grafik.stufe);
  }

  bauen() {
    if (this.pipeline) return;
    const U = this.U, p = new T.RenderPipeline(this.g.r), szene = this.szenePass = pass(this.g.szene, this.g.kamera), bild = szene.getTextureNode('output');
    this.glanz = bloom(bild, 0.3, 0.35, 0.98);
    p.outputNode = Fn(() => {
      const u = screenUV, seite = vec2(screenSize.x.div(screenSize.y), 1), m = u.sub(0.5), r = length(m.mul(seite));
      // Tempo-Zug: sechs Proben zur Mitte hin, Weite wächst nach außen
      const zug = m.mul(U.tempo.mul(0.05)).mul(smoothstep(0.38, 1, r)), c = bild.sample(u).rgb.toVar(), w = vec3(0).toVar();
      for (let i = 1; i <= 5; i++) w.addAssign(bild.sample(u.sub(zug.mul(i / 5))).rgb);
      c.assign(mix(c, c.add(w).div(6), smoothstep(0.0, 0.004, length(zug))));
      c.addAssign(this.glanz.rgb);
      const l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c.assign(mix(vec3(l), c, 0.94));
      const k = min(c, vec3(1)); c.assign(mix(c, k.mul(k).mul(float(3).sub(k.mul(2))).add(c.sub(k)), 0.24));                  // sanfte Kurve: Tiefen satter, Lichter ruhiger
      c.assign(mix(c, c.mul(vec3(0.44, 0.41, 0.37)), smoothstep(0.5, 1.2, r).mul(0.6)));
      const q = fract(sin(dot(screenCoordinate.xy.add(U.korn), vec2(12.9898, 78.233))).mul(43758.5453));
      return vec4(max(c.mul(float(1).add(q.sub(0.5).mul(0.07))), vec3(0)), 1);   // Korn im Verhältnis zur Helligkeit, sonst rauscht das Dunkle
    })();
    this.pipeline = p;
  }

  stufeSetzen(stufe) { this.an = stufe !== 'leicht'; if (this.an) this.bauen(); }

  // Stoffe der Szene schon beim Laden übersetzen, passend zu dem Bildziel, in das nachher wirklich gezeichnet wird
  async uebersetzen() { try { await this.szenePass.compileAsync(this.g.r); } catch (e) { /* übersetzt dann beim ersten Bild */ } }

  // je Bild: Zug am Rand (0 … 1)
  bild(tempo) { this.U.tempo.value = tempo; this.U.korn.value = (this.U.korn.value + 7.13) % 97; }

  render() {
    try { this.pipeline.render(); }
    catch (e) { console.warn('Nachbild aus', e); this.an = false; this.g.r.render(this.g.szene, this.g.kamera); }
  }
}
