// Lebende Stränge: ein Schlauch aus Fleisch zwischen zwei Punkten, der hängt, pumpt und, wenn man ihn kappt, peitscht und ausläuft. Darin
// rutschen Beulen entlang: So füttert der erste Baum, was an ihm hängt. Ein Netz je Strang, die Punkte rechnet die CPU (Verlet, 20 Glieder).
import * as T from 'drei';

const _d = new T.Vector3(), _q = new T.Vector3(), _h = new T.Vector3(), _v = new T.Vector3(), OBEN = new T.Vector3(0, 1, 0), QUER = new T.Vector3(1, 0, 0);

export class Schlauch {
  // a, b = Enden (Vector3, werden je Bild gelesen), r = Dicke, durch = wie weit er durchhängt, dick(u) = Verlauf der Dicke
  constructor(szene, stoff, { a, b, r = 1.2, durch = 0, glieder = 20, seiten = 8, dick = null, ton = 0.44 }) {
    Object.assign(this, { a, b, r, durch, n: glieder, s: seiten, dick, beulen: [], lose: 0, t: Math.random() * 9 }); const N = (glieder + 1) * (seiten + 1), g = this.g = new T.BufferGeometry(), tn = new Float32Array(N * 4), idx = [];
    this.pos = new T.BufferAttribute(new Float32Array(N * 3), 3).setUsage(T.DynamicDrawUsage); this.nor = new T.BufferAttribute(new Float32Array(N * 3), 3).setUsage(T.DynamicDrawUsage);
    for (let i = 0; i <= glieder; i++) for (let k = 0; k <= seiten; k++) { const t = ton * (0.86 + 0.2 * Math.sin(i * 1.7 + k * 2.1)); tn.set([t, t, t, 0], (i * (seiten + 1) + k) * 4); }
    for (let i = 0; i < glieder; i++) for (let k = 0; k < seiten; k++) { const p = i * (seiten + 1) + k, q = p + seiten + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); }
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('ton', new T.BufferAttribute(tn, 4)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(N * 2), 2)); g.setIndex(idx);
    this.netz = new T.Mesh(g, stoff); this.netz.frustumCulled = false; this.netz.receiveShadow = true; this.netz.matrixAutoUpdate = false; szene.add(this.netz);
    this.p = Array.from({ length: glieder + 1 }, () => new T.Vector3()); this.alt = this.p.map(() => new T.Vector3()); this.heil(); this.bild(0);
  }
  heil() { this.lose = 0; this.beulen.length = 0; this.netz.visible = true; this.stellen(); }
  // In Ruhe: ein Bogen, der leicht durchhängt
  stellen() { for (let i = 0; i <= this.n; i++) { const u = i / this.n; this.p[i].lerpVectors(this.a, this.b, u); this.p[i].y -= this.durch * 4 * u * (1 - u); } for (let i = 0; i <= this.n; i++) this.alt[i].copy(this.p[i]); }
  // Eine Beule wandert von b nach a (oder umgekehrt), dauer in s, gross = Vielfaches der Dicke
  beule(dauer = 2.6, gross = 0.8, rueck = false) { this.beulen.push({ t: 0, dauer, gross, rueck }); }
  // Gekappt am Ende a (seite 0) oder b (1): dieses Ende fällt, schleudert und blutet. stoss = Ruck
  kappen(seite, stoss = null) { this.lose = seite ? 2 : 1; for (let i = 0; i <= this.n; i++) this.alt[i].copy(this.p[i]); if (stoss) { const i = seite ? this.n : 0; for (let k = 0; k < 5; k++) this.alt[Math.abs(i - k)].addScaledVector(stoss, -0.016 * (1 - k / 5)); } let l = 0; for (let i = 0; i < this.n; i++) l += this.p[i].distanceTo(this.p[i + 1]); this.l = l / this.n * 0.94; this.tFrei = 0; }
  get ende() { return this.p[this.lose === 2 ? this.n : 0]; }
  bild(dt) {
    this.t += dt; const n = this.n, P = this.p, A = this.alt;
    if (this.lose && dt > 0) {
      this.tFrei += dt; for (let i = 0; i <= n; i++) { _v.subVectors(P[i], A[i]).multiplyScalar(0.992); A[i].copy(P[i]); P[i].add(_v); P[i].y -= 13 * dt * dt; if (P[i].y < this.r * 0.7) { P[i].y = this.r * 0.7; A[i].lerp(P[i], 0.4); } }
      for (let k = 0; k < 7; k++) { if (this.lose === 1) P[n].copy(this.b); else P[0].copy(this.a); for (let i = 0; i < n; i++) { _d.subVectors(P[i + 1], P[i]); const l = _d.length() || 1e-4, f = (l - this.l) / l * 0.5; P[i].addScaledVector(_d, f); P[i + 1].addScaledVector(_d, -f); } }
      if (this.lose === 1) P[n].copy(this.b); else P[0].copy(this.a);
    } else if (!this.lose) { this.stellen(); const w = 0.012 * this.durch + 0.06; for (let i = 1; i < n; i++) { const u = Math.sin(i / n * Math.PI); P[i].x += Math.sin(this.t * 0.7 + i * 0.5) * w * u * 3; P[i].z += Math.cos(this.t * 0.6 + i * 0.45) * w * u * 3; } }
    for (let i = this.beulen.length - 1; i >= 0; i--) if ((this.beulen[i].t += dt) > this.beulen[i].dauer) this.beulen.splice(i, 1);
    const s = this.s, po = this.pos.array, no = this.nor.array; _q.set(0, 0, 0);
    for (let i = 0; i <= n; i++) {
      _d.subVectors(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)]).normalize(); if (!i) _q.crossVectors(_d, Math.abs(_d.y) > 0.9 ? QUER : OBEN); else _q.addScaledVector(_d, -_q.dot(_d)); _q.normalize(); _h.crossVectors(_q, _d);   // der Rahmen läuft mit, nichts verdreht sich
      const u = i / n; let r = this.r * (this.dick ? this.dick(u) : 1) * (1 + 0.07 * Math.sin(u * 9 - this.t * 5)); for (const b of this.beulen) { const m = b.t / b.dauer, c = b.rueck ? m : 1 - m; r += this.r * b.gross * Math.exp(-(((u - c) * n / 1.5) ** 2)); } if (this.lose) { const e = this.lose === 2 ? 1 - u : u; r *= Math.max(0.35, 1 - 0.35 * Math.min(1, this.tFrei * 0.4)) * (e < 0.05 ? 0.75 : 1); }
      for (let k = 0; k <= s; k++) { const w = k / s * 6.2832, c = Math.cos(w), t = Math.sin(w), o = (i * (s + 1) + k) * 3, x = _q.x * c + _h.x * t, y = _q.y * c + _h.y * t, z = _q.z * c + _h.z * t, R = r * (1 + 0.08 * Math.sin(k * 2.4 + i)); po[o] = P[i].x + x * R; po[o + 1] = P[i].y + y * R; po[o + 2] = P[i].z + z * R; no[o] = x; no[o + 1] = y; no[o + 2] = z; }
    }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
}
