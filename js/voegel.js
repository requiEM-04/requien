// Vögel („Weck die Stadt“): der goldene Lotse, der zum nächsten Splitter vorausfliegt, und Taubenschwärme, die auf den Dächern
// sitzen und auffliegen, wenn man vorbeirennt. Alle Vögel einer Art sind ein Zeichenaufruf, die Flügel schlagen im Vertex-Schritt.
import * as T from 'drei';
import { FARBEN, PALETTE } from './farben.js?v=v0.17';
import { WELT, dunst } from './stoffe.js?v=v0.17';
import { R } from './physik.js?v=v0.17';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), zuf = (a, b) => a + Math.random() * (b - a);

// Ein Vogel in Flächen, Blick nach +z: Rumpf, Schwanz, zwei zweiteilige Flügel. ton = Helligkeitsstufe der Fläche
function form() {
  const pos = [], ton = [], tri = (a, b, c, t) => { pos.push(...a, ...b, ...c); ton.push(t, t, t); };
  const S = [0, 0.03, 0.3], O = [0, 0.09, 0.02], U = [0, -0.07, 0.04], H = [0, 0.03, -0.24];
  for (const s of [-1, 1]) {
    const Q = [s * 0.075, 0.01, 0.04]; tri(S, O, Q, 1); tri(O, H, Q, 0.8); tri(S, Q, U, 0.35); tri(U, Q, H, 0.2);
    tri(H, [s * 0.1, 0.03, -0.42], [0, 0.03, -0.36], 0.6);
    const a = [s * 0.05, 0.05, 0.15], b = [s * 0.05, 0.05, -0.1], c = [s * 0.34, 0.05, 0.19], d = [s * 0.32, 0.05, -0.06], e = [s * 0.68, 0.05, 0.0];
    tri(a, c, b, 0.9); tri(b, c, d, 0.7); tri(c, e, d, 0.5);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('ton', new T.Float32BufferAttribute(ton, 1)); return g;
}

class Voegel {
  constructor(szene, n, gold) {
    const { Fn, abs, attribute, cameraProjectionMatrix, cameraViewMatrix, color, cos, float, mix, positionGeometry, sin, step, varying, vec3, vec4 } = T.TSL;
    const f = form(), g = new T.InstancedBufferGeometry(); for (const k of ['position', 'ton']) g.setAttribute(k, f.attributes[k]); g.instanceCount = n;
    const puffer = name => { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.ort = puffer('ort'); this.lage = puffer('lage');   // ort: x, y, z, Blick; lage: Neigung, Flügel offen, Schlag, Größe
    const o = attribute('ort', 'vec4'), l = attribute('lage', 'vec4'), p = positionGeometry, w = abs(p.x), schlag = sin(l.z).mul(0.85).add(0.12).mul(l.y);
    const x = p.x.mul(mix(float(0.24), cos(schlag), l.y)), y = p.y.add(w.mul(sin(schlag))), z = p.z.sub(w.mul(float(1).sub(l.y)).mul(0.55));
    const y2 = y.mul(cos(l.x)).add(z.mul(sin(l.x))), z2 = z.mul(cos(l.x)).sub(y.mul(sin(l.x)));
    const q = o.xyz.add(vec3(x.mul(cos(o.w)).add(z2.mul(sin(o.w))), y2, z2.mul(cos(o.w)).sub(x.mul(sin(o.w)))).mul(l.w));
    const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.side = T.DoubleSide; m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(q, 1)));
    const t = varying(attribute('ton', 'float')), wp = varying(q), C = gold ? PALETTE.gold : PALETTE.hell;
    m.colorNode = Fn(() => { const c = mix(mix(color(C[2]), color(C[1]), step(0.3, t)), color(C[0]), step(0.75, t)); return gold ? vec4(c.mul(1.45), 1) : vec4(dunst(c.mul(0.8), wp), 1); })();
    this.netz = new T.Mesh(g, m); this.netz.frustumCulled = false; szene.add(this.netz);
  }
  setzen(i, p, blick, nick, offen, schlag, gross) { this.ort.setXYZW(i, p.x, p.y, p.z, blick); this.lage.setXYZW(i, nick, offen, schlag, gross); this.ort.needsUpdate = this.lage.needsUpdate = true; }
}

// ---------- Lotse ----------
// Kommt, wenn man eine Weile nichts gefunden hat, fliegt vor einem her zum nächsten Splitter und kreist dort. Verstecke verrät er nicht.
const GEDULD = 16, SPUR = 18;
export class Lotse {
  constructor(szene, { sammeln, funde, welt, ohne }) {
    Object.assign(this, { sammeln, funde, welt, ohne }); this.still = GEDULD - 7; this.da = 0; this.ziel = -1; this.p = V(); this.v = V(); this.hoch = 0; this.suchT = 0; this.freiT = 0; this.schlag = 0; this.blick = 0; this.runde = 0; this._g = V(); this._r = V();
    this.vogel = new Voegel(szene, 1, true);
    // goldener Faden hinter ihm
    const { Fn, attribute, color, varying, vec4 } = T.TSL, g = new T.BufferGeometry(), idx = [], a = [];
    this.band = new T.BufferAttribute(new Float32Array(SPUR * 6), 3); this.band.setUsage(T.DynamicDrawUsage); g.setAttribute('position', this.band);
    for (let i = 0; i < SPUR; i++) { const w = 1 - i / (SPUR - 1); a.push(w, w); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
    g.setAttribute('kraft', new T.Float32BufferAttribute(a, 1)); g.setIndex(idx);
    const m = new T.NodeMaterial(); m.lights = false; m.fog = false; m.transparent = true; m.depthWrite = false; m.side = T.DoubleSide; const k = varying(attribute('kraft', 'float'));
    m.colorNode = Fn(() => vec4(color(PALETTE.gold[1]).mul(1.3), k.mul(k).mul(0.75)))();
    this.spur = Array.from({ length: SPUR }, () => V()); this.faden = new T.Mesh(g, m); this.faden.frustumCulled = false; this.faden.renderOrder = 3; szene.add(this.faden);
    this.vogel.netz.visible = this.faden.visible = false;
  }
  get sichtbar() { return this.da > 0.3; }
  gefunden() { this.still = 0; }
  suchen(f) {
    const S = this.sammeln, b = this.funde.bezirk, nahe = (von, bis) => { let k = -1, w = Infinity; for (let i = von; i < bis; i++) if (!S.gefunden.has(i)) { const p = S.punkte[i], d = Math.hypot(p.x - f.x, p.z - f.z) + Math.abs(p.y - f.y) * 1.6; if (d < w) { w = d; k = i; } } return [k, w]; };
    let [k, w] = nahe(b.ab, b.bis); if (k < 0) [k, w] = nahe(0, S.punkte.length);   // Viertel fertig: weiter ins nächste
    // beim alten Ziel bleiben, solange kein anderes deutlich näher liegt
    if (this.ziel >= 0 && !S.gefunden.has(this.ziel)) { const p = S.punkte[this.ziel], alt = Math.hypot(p.x - f.x, p.z - f.z) + Math.abs(p.y - f.y) * 1.6; if (k < 0 || w > alt * 0.6) return; }
    this.ziel = k;
  }
  bild(dt, f, v, spielt, gier = 0) {
    if (spielt) this.still += dt;
    if ((this.suchT -= dt) <= 0) { this.suchT = 0.5; this.suchen(f); }
    const will = this.still > GEDULD && this.ziel >= 0;
    if (!will && this.da <= 0) return;
    if (will && this.da <= 0) { const g = this.blick; this.p.set(f.x - Math.sin(g) * 3, f.y + 7, f.z - Math.cos(g) * 3); this.v.set(0, 0, 0); for (const s of this.spur) s.copy(this.p); }
    this.da = Math.max(0, Math.min(1, this.da + (will ? dt : -dt) * 1.4));
    const G = this._g, z = this.sammeln.punkte[Math.max(0, this.ziel)], tempo = Math.hypot(v.x, v.z); this.runde += dt * 2.2; this.zeit = will ? (this.zeit || 0) + dt : 0;
    if (will) {
      const dx = z.x - f.x, dy = z.y - f.y, dz = z.z - f.z, d = Math.hypot(dx, dy, dz) || 1, vor = Math.min(d, 9 + tempo * 0.4), nah = d < vor + 0.5;
      G.set(f.x + dx * vor / d, f.y + dy * vor / d + (nah ? 1.5 : 2.4) + this.hoch, f.z + dz * vor / d);
      // liegt das Ziel hinter einem, kommt er alle neun Sekunden kurz ins Bild und zeigt die Richtung
      const sx = -Math.sin(gier), sz = -Math.cos(gier); if (!nah && this.zeit % 9 < 2 && (dx * sx + dz * sz) / (Math.hypot(dx, dz) || 1) < 0.7) G.set(f.x + sx * 7, f.y + 2.6, f.z + sz * 7);
      const r = nah ? 1.7 : 0.7; G.x += Math.cos(this.runde) * r; G.z += Math.sin(this.runde) * r; G.y += Math.sin(this.runde * 0.7) * 0.3;
      // hinter einer Wand steigt er, bis man ihn wieder sieht
      if ((this.freiT -= dt) <= 0) {
        this.freiT = 0.2; const a = this._r.set(G.x - f.x, G.y - f.y - 1.6, G.z - f.z), l = a.length() || 1; a.divideScalar(l);
        this.zu = !nah && !!this.welt.castRay(new R.Ray({ x: f.x, y: f.y + 1.6, z: f.z }, { x: a.x, y: a.y, z: a.z }), l, true, undefined, undefined, this.ohne);
      }
      this.hoch = this.zu ? Math.min(14, this.hoch + dt * 9) : Math.max(0, this.hoch - dt * 1.5);
    } else G.set(this.p.x + this.v.x, this.p.y + 9, this.p.z + this.v.z);
    // weiche Feder, mit der Figur mitgerechnet, damit er auch bei hohem Tempo vorn bleibt
    this.v.x += ((G.x - this.p.x) * 14 + (v.x - this.v.x) * 6.5) * dt; this.v.y += ((G.y - this.p.y) * 14 - this.v.y * 6.5) * dt; this.v.z += ((G.z - this.p.z) * 14 + (v.z - this.v.z) * 6.5) * dt;
    this.p.addScaledVector(this.v, dt);
    const vh = Math.hypot(this.v.x, this.v.z); if (vh > 0.4) { const b = Math.atan2(this.v.x, this.v.z), u = Math.atan2(Math.sin(b - this.blick), Math.cos(b - this.blick)); this.blick += u * Math.min(1, dt * 7); }
    this.schlag += dt * (this.v.y > 1 ? 19 : 12);
    this.vogel.setzen(0, this.p, this.blick, Math.max(-0.6, Math.min(0.6, this.v.y / (vh + 6))), 1, this.schlag, 1.5 * this.da);
    // Faden nachziehen: feste Schrittweite, damit er bei jedem Tempo gleich dicht ist
    const s = this.spur; if (s[1].distanceToSquared(this.p) > 0.12) { s.unshift(s.pop()); } s[0].copy(this.p);
    for (let i = 0; i < SPUR; i++) { const a = s[Math.max(0, i - 1)], b = s[Math.min(SPUR - 1, i + 1)], l = Math.hypot(a.x - b.x, a.z - b.z) || 1, w = 0.07 * (1 - i / SPUR) * this.da, qx = (a.z - b.z) / l * w, qz = (b.x - a.x) / l * w; this.band.setXYZ(i * 2, s[i].x + qx, s[i].y + w * 0.6, s[i].z + qz); this.band.setXYZ(i * 2 + 1, s[i].x - qx, s[i].y - w * 0.6, s[i].z - qz); }
    this.band.needsUpdate = true; this.vogel.netz.visible = this.faden.visible = this.da > 0;
  }
}

// ---------- Schwärme ----------
const JE = 8, SCHWAERME = 15, SCHEU = 7.5;
export class Schwaerme {
  // Sitzplätze: ebene Stellen neben Splittern, per Strahl nach unten gesucht, damit niemand in der Luft oder in einer Wand sitzt
  constructor(szene, welt, orte, ohne) {
    this.liste = []; let saat = 5; const rnd = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
    const boden = (x, y, z) => { const h = welt.castRayAndGetNormal(new R.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 5, true, undefined, undefined, ohne); return h && h.normal.y > 0.98 && h.timeOfImpact > 0.3 ? y - h.timeOfImpact : null; };
    for (const p of orte) {
      if (this.liste.length >= SCHWAERME) break;
      if (this.liste.some(s => Math.hypot(s.m.x - p.x, s.m.y - p.y, s.m.z - p.z) < 30)) continue;
      for (let k = 0; k < 6; k++) {
        const w = rnd() * 6.283, mx = p.x + Math.cos(w) * 3.4, mz = p.z + Math.sin(w) * 3.4, y0 = boden(mx, p.y + 1, mz); if (y0 === null) continue;
        const heim = []; for (let j = 0; j < 40 && heim.length < JE; j++) { const a = rnd() * 6.283, r = 0.4 + rnd() * 2, x = mx + Math.cos(a) * r, z = mz + Math.sin(a) * r, y = boden(x, p.y + 1, z); if (y !== null && Math.abs(y - y0) < 0.05 && heim.every(h => Math.hypot(h.x - x, h.z - z) > 0.45)) heim.push(V(x, y, z)); }
        if (heim.length < JE) continue;
        this.liste.push({ m: V(mx, y0, mz), oben: false, t: 0, neu: true, voegel: heim.map(h => ({ h, p: h.clone(), v: V(), b: rnd() * 6.283, s: rnd() * 6, o: V((rnd() - 0.5) * 7, (rnd() - 0.5) * 3.5, (rnd() - 0.5) * 7), offen: 0, g: 0.8 + rnd() * 0.25 })) }); break;
      }
    }
    this.V = new Voegel(szene, Math.max(1, this.liste.length * JE), false); this._a = V(); this.t = 0;
    this.liste.forEach((s, i) => s.voegel.forEach((q, j) => { q.i = i * JE + j; this.V.setzen(q.i, this.sitz(q), q.b, 0.1, 0, 0, q.g); }));
  }
  sitz(q) { return this._a ? this._a.set(q.p.x, q.p.y + 0.07, q.p.z) : q.p.clone().setY(q.p.y + 0.07); }
  // gibt den Abstand zurück, wenn in diesem Bild ein Schwarm auffliegt, sonst 0
  bild(dt, f, v) {
    let laut = 0; this.t += dt; const tempo = Math.hypot(v.x, v.z);
    for (const s of this.liste) {
      const d = Math.hypot(s.m.x - f.x, s.m.y - f.y, s.m.z - f.z);
      if (!s.oben) {
        if (d > 45) continue;
        if (d < 3 || d < SCHEU + tempo * 0.35 && tempo > 3) { s.oben = true; s.t = 0; s.w = zuf(0, 6.283); s.r = Math.random() < 0.5 ? 1 : -1; s.dx = v.x / (tempo || 1); s.dz = v.z / (tempo || 1); laut = Math.max(laut, 1 / Math.max(1, d / 6)); for (const q of s.voegel) { const a = Math.atan2(q.p.x - f.x, q.p.z - f.z) + zuf(-0.5, 0.5); q.v.set(Math.sin(a) * 3 + v.x * 0.35, zuf(5, 8), Math.cos(a) * 3 + v.z * 0.35); q.wart = zuf(0, 0.22); } }
        else for (const q of s.voegel) { const n = Math.sin(this.t * 1.3 + q.s * 9), pick = n > 0.55 ? Math.sin(this.t * 11 + q.s) * 0.35 - 0.35 : 0.1; this.V.setzen(q.i, this.sitz(q), q.b + Math.sin(this.t * 0.4 + q.s * 5) * 0.5, pick, 0, 0, q.g); }   // picken und umsehen
        continue;
      }
      s.t += dt; if (d > 260) { s.oben = false; for (const q of s.voegel) { q.p.copy(q.h); q.offen = 0; this.V.setzen(q.i, this.sitz(q), q.b, 0.1, 0, 0, q.g); } continue; }
      // Runde über dem Dach, erst mit dem Lauf mit, dann im Bogen; zurück, wenn es unten ruhig ist
      const heim = s.t > 8 && d > 16, w = s.w + s.t * 0.75 * s.r, auf = Math.min(1, s.t / 2.5), cx = s.m.x + s.dx * 14 * auf + Math.cos(w) * 15 * auf, cz = s.m.z + s.dz * 14 * auf + Math.sin(w) * 15 * auf, cy = s.m.y + 4 + auf * 8; let sitzen = 0;
      for (const q of s.voegel) {
        if (q.wart > 0) { q.wart -= dt; continue; }
        const zx = heim ? q.h.x : cx + q.o.x, zy = heim ? q.h.y : cy + q.o.y, zz = heim ? q.h.z : cz + q.o.z, dx = zx - q.p.x, dy = zy - q.p.y, dz = zz - q.p.z, l = Math.max(1e-6, Math.hypot(dx, dy, dz));
        if (heim && l < 0.35) { q.p.copy(q.h); q.v.set(0, 0, 0); q.offen = Math.max(0, q.offen - dt * 4); if (q.offen <= 0) sitzen++; }
        else {
          const soll = heim ? Math.min(9, 0.8 + l * 1.1) : Math.min(13, 5 + l * 0.8), zug = Math.min(1, dt * (heim ? 3.5 : 1.9)); q.v.x += (dx / l * soll - q.v.x) * zug; q.v.y += (dy / l * soll - q.v.y) * zug; q.v.z += (dz / l * soll - q.v.z) * zug;
          q.p.addScaledVector(q.v, dt); q.offen = Math.min(1, q.offen + dt * 9);
          const b = Math.atan2(q.v.x, q.v.z), u = Math.atan2(Math.sin(b - q.b), Math.cos(b - q.b)); q.b += u * Math.min(1, dt * 8);
        }
        q.s += dt * (q.v.y > 1.5 || heim ? 26 : 15); const vh = Math.hypot(q.v.x, q.v.z);
        this.V.setzen(q.i, this.sitz(q), q.b, q.offen * Math.max(-0.5, Math.min(0.8, q.v.y / (vh + 4))), q.offen, q.s, q.g);
      }
      if (sitzen === s.voegel.length) s.oben = false;
    }
    return laut;
  }
}
