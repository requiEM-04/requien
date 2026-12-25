// PLATZHALTER für das Modell des Riesen, gleiche Schnittstelle wie das fertige js/riese.js aus /mnt/project-files/riese/paket/. Wird ersetzt.
import * as T from 'drei';
import { toon, glut } from './stoffe.js?v=v0.16';
import { PALETTE } from './farben.js?v=v0.16';
const KN = { Wurzel: [null, 0, 0, 0], Becken: ['Wurzel', 0, 13, 0], Bauch: ['Becken', 0, 2.4, 0], Brust: ['Bauch', 0, 2.8, 0], Hals: ['Brust', 0, 3.6, 0], Kopf: ['Hals', 0, 1.2, 0.4], Maske: ['Kopf', 0, 1.6, 1.4] };
for (const [s, x] of [['L', 1], ['R', -1]]) Object.assign(KN, { ['Schulter_' + s]: ['Brust', x * 2.6, 2.6, 0], ['Oberarm_' + s]: ['Schulter_' + s, x * 2.2, 0, 0], ['Unterarm_' + s]: ['Oberarm_' + s, 0, -5.2, 0], ['Hand_' + s]: ['Unterarm_' + s, 0, -4.8, 0], ['Finger_' + s]: ['Hand_' + s, 0, -1.6, 0], ['Oberschenkel_' + s]: ['Becken', x * 2.2, -0.6, 0], ['Unterschenkel_' + s]: ['Oberschenkel_' + s, 0, -5.8, 0], ['Fuss_' + s]: ['Unterschenkel_' + s, 0, -5.6, 0], ['Zehen_' + s]: ['Fuss_' + s, 0, -0.6, 2.2] });
const TEILE = [['Becken', 'Bauch', 3, 3.4], ['Bauch', 'Brust', 3.2, 3.8], ['Brust', 'Hals', 4.2, 2.4], ['Hals', 'Maske', 1.4, 2.4]];
for (const s of 'LR') TEILE.push(['Oberarm_' + s, 'Unterarm_' + s, 1.5, 1.1], ['Unterarm_' + s, 'Hand_' + s, 1.2, 1.5], ['Hand_' + s, 'Finger_' + s, 1.5, 1.1], ['Oberschenkel_' + s, 'Unterschenkel_' + s, 2.1, 1.5], ['Unterschenkel_' + s, 'Fuss_' + s, 1.5, 1.4], ['Fuss_' + s, 'Zehen_' + s, 1.3, 1.1]);
const steh = { Oberarm_L: [0, 0, 0.2], Oberarm_R: [0, 0, -0.2], Unterarm_L: [-0.3, 0, 0], Unterarm_R: [-0.3, 0, 0] }, knie = { Becken: [0.15, 0, 0, 0, -5.6, 0], Oberschenkel_L: [-1.1, 0, 0], Oberschenkel_R: [-0.2, 0, 0], Unterschenkel_L: [1.9, 0, 0], Unterschenkel_R: [1.6, 0, 0], Oberarm_L: [-0.7, 0, 0.3], Oberarm_R: [-0.7, 0, -0.3], Bauch: [0.35, 0, 0] };
const hock = { Becken: [0.5, 0, 0, 0, -9.5, 0], Oberschenkel_L: [-2, 0, 0.3], Oberschenkel_R: [-2, 0, -0.3], Unterschenkel_L: [2.3, 0, 0], Unterschenkel_R: [2.3, 0, 0], Bauch: [0.4, 0, 0], Brust: [0.4, 0, 0], Hals: [0.4, 0, 0], Oberarm_L: [-0.9, 0, 0.2], Oberarm_R: [-0.9, 0, -0.2] };
const arm = (s, a, b) => ({ ['Oberarm_' + s]: a, ['Unterarm_' + s]: b }), sp = s => s === 'L' ? 1 : -1;
const wisch = s => ({ dauer: 2.2, treffer: [0.95, 1.35], keys: [[0, {}], [0.85, { ...arm(s, [-0.9, 0, sp(s) * 1.5], [-0.4, 0, 0]), Bauch: [0, sp(s) * 0.7, 0] }], [1.3, { ...arm(s, [-1.4, 0, sp(s) * -0.6], [-0.2, 0, 0]), Bauch: [0.1, sp(s) * -0.6, 0] }], [2.2, {}]] });
const CLIPS = { Stehen: { dauer: 4, schleife: true, keys: [[0, {}], [2, { Brust: [0.05, 0, 0] }], [4, {}]] }, Schlafen: { dauer: 4, schleife: true, keys: [[0, hock], [4, hock]] },
  Gehen: { dauer: 3.6, schleife: true, tempo: 4, tritte: [0.9, 2.7], keys: [[0, { Oberschenkel_L: [-0.5, 0, 0], Oberschenkel_R: [0.4, 0, 0] }], [0.9, { Unterschenkel_R: [0.8, 0, 0] }], [1.8, { Oberschenkel_L: [0.4, 0, 0], Oberschenkel_R: [-0.5, 0, 0] }], [2.7, { Unterschenkel_L: [0.8, 0, 0] }], [3.6, { Oberschenkel_L: [-0.5, 0, 0], Oberschenkel_R: [0.4, 0, 0] }]] },
  Drehen_L: { dauer: 1.8, tritte: [0.8, 1.6], keys: [[0, {}], [0.8, { Unterschenkel_L: [0.6, 0, 0] }], [1.8, {}]] }, Drehen_R: { dauer: 1.8, tritte: [0.8, 1.6], keys: [[0, {}], [0.8, { Unterschenkel_R: [0.6, 0, 0] }], [1.8, {}]] },
  Wischen_L: wisch('L'), Wischen_R: wisch('R'), Greifen_R: { dauer: 1.9, treffer: [0.95, 1.45], keys: [[0, {}], [0.8, arm('R', [0.5, 0, -0.9], [-0.9, 0, 0])], [1.3, arm('R', [-1.7, 0, 0], [0, 0, 0])], [1.9, arm('R', [-1.5, 0, 0.2], [-0.5, 0, 0])]] },
  Halten_R: { dauer: 2.5, schleife: true, keys: [[0, arm('R', [-1.7, 0, 0.5], [-1, 0, 0])], [2.5, arm('R', [-1.7, 0, 0.5], [-1, 0, 0])]] }, Zerdruecken_R: { dauer: 1.2, treffer: [0.4, 0.5], keys: [[0, arm('R', [-1.7, 0, 0.5], [-1, 0, 0])], [1.2, {}]] }, Loslassen_R: { dauer: 1.4, keys: [[0, arm('R', [-1.7, 0, 0.5], [-1, 0, 0])], [0.3, arm('R', [-1.2, 0, -1], [0, 0, 0])], [1.4, {}]] },
  Schlag_Boden: { dauer: 2.6, treffer: [1.15, 1.35], tritte: [1.2], keys: [[0, {}], [0.95, { ...arm('L', [-2.8, 0, 0], [-0.3, 0, 0]), ...arm('R', [-2.8, 0, 0], [-0.3, 0, 0]), Bauch: [-0.3, 0, 0] }], [1.2, { ...arm('L', [-0.9, 0, 0], [0, 0, 0]), ...arm('R', [-0.9, 0, 0], [0, 0, 0]), Bauch: [0.9, 0, 0], Becken: [0, 0, 0, 0, -3, 0], Oberschenkel_L: [-0.8, 0, 0], Oberschenkel_R: [-0.8, 0, 0], Unterschenkel_L: [1.2, 0, 0], Unterschenkel_R: [1.2, 0, 0] }], [2.6, {}]] },
  Stampfen: { dauer: 1.8, treffer: [0.9, 1.05], tritte: [0.95], keys: [[0, {}], [0.75, { Oberschenkel_R: [-1.4, 0, 0], Unterschenkel_R: [1.3, 0, 0] }], [0.95, {}], [1.8, {}]] },
  Nacken_Schutz: { dauer: 2.6, keys: [[0, {}], [0.5, arm('R', [-3, 0, 0.7], [-1.9, 0, 0])], [2.1, arm('R', [-3, 0, 0.7], [-1.9, 0, 0])], [2.6, {}]] }, Treffer: { dauer: 1.1, keys: [[0, {}], [0.2, { Brust: [0.4, 0.2, 0], Hals: [0.4, 0, 0] }], [1.1, {}]] },
  Taumeln_Start: { dauer: 1.3, tritte: [1.0], keys: [[0, {}], [1.0, knie], [1.3, knie]] }, Taumeln: { dauer: 2, schleife: true, keys: [[0, knie], [2, knie]] }, Taumeln_Ende: { dauer: 1.6, keys: [[0, knie], [1.6, {}]] },
  Droehnen: { dauer: 2.6, keys: [[0, {}], [0.8, { Bauch: [-0.4, 0, 0], Hals: [-0.4, 0, 0], ...arm('L', [0.4, 0, 0.9], [0, 0, 0]), ...arm('R', [0.4, 0, -0.9], [0, 0, 0]) }], [2.1, { Bauch: [-0.4, 0, 0] }], [2.6, {}]] }, Auftritt: { dauer: 5, tritte: [2.4, 3.6], keys: [[0, hock], [1.2, hock], [3.4, {}], [5, {}]] },
  Tod: { dauer: 4.6, tritte: [1.2, 3.1], keys: [[0, {}], [1.2, knie], [2, knie], [3.1, { Becken: [1.5, 0, 0, 0, -11.5, 4], Oberschenkel_L: [0, 0, 0], Unterschenkel_L: [0.2, 0, 0] }], [4.6, { Becken: [1.5, 0, 0, 0, -11.5, 4] }]] } };
export class Riese {
  async laden() {
    this.gruppe = new T.Group(); this.kn = {}; const st = toon('rinde', { muster: null }), ma = toon('hell', { muster: null });
    for (const [n, [v, x, y, z]] of Object.entries(KN)) { const o = this.kn[n] = new T.Object3D(); o.name = n; o.position.set(x, y, z); o.userData.p = o.position.clone(); (v ? this.kn[v] : this.gruppe).add(o); }
    for (const [a, b, r, q] of TEILE) { const e = this.kn[b].position, l = e.length(), g = new T.CylinderGeometry(q, r, l + r * 0.6, 9, 1); g.translate(0, l / 2, 0); const m = new T.Mesh(g, st); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), e.clone().normalize()); m.receiveShadow = true; this.kn[a].add(m); }
    { const m = new T.Mesh(new T.SphereGeometry(1.7, 16, 12), ma); m.scale.set(1, 1.35, 0.5); this.kn.Maske.add(m); }
    const punkt = (n, v, x, y, z) => { const o = this.kn[n] = new T.Object3D(); o.name = n; o.position.set(x, y, z); this.kn[v].add(o); return o; };
    punkt('Faust_R', 'Hand_R', 0, -1.6, 1); this.zonen = [];
    for (const [n, v, x, y, z, r] of [['Nacken', 'Hals', 0, 0.2, -2.3, 1.5], ['Knie_L', 'Unterschenkel_L', 0, 0, 1.4, 1.5], ['Knie_R', 'Unterschenkel_R', 0, 0, 1.4, 1.5]]) { const o = punkt('Zone_' + n, v, x, y, z), m = new T.Mesh(new T.BoxGeometry(r * 1.5, r * 0.5, r * 0.8), glut(PALETTE.schwach, 1.4)); o.add(m); const Z = { name: n, p: new T.Vector3(), r, zustand: 'aus', setzen: s => { Z.zustand = s; m.visible = s === 'an'; } }; Z.setzen('aus'); this.zonen.push(Z); }
    this._e = new T.Euler(); this._q = new T.Quaternion(); this.clip = null; this.spiele('Stehen'); this.bild(0); return this;
  }
  daten(n) { return CLIPS[n]; }
  k(n) { return this.kn[n]; }
  punkt(n, z = new T.Vector3()) { return z.setFromMatrixPosition(this.kn[n].matrixWorld); }
  zone(n) { return this.zonen.find(z => z.name === n); }
  spiele(name, { tempo = 1, blende = 0.25, beiEnde = null } = {}) { this.name = name; this.clip = CLIPS[name]; this.t = 0; this.rate = tempo; this.beiEnde = beiEnde; this.misch = blende; }
  zielArm(s, p, w) { this.arm = { s, p, w }; } zielBlick(p) { this.blick = p; }
  bild(dt) {
    this.t += dt * this.rate; const c = this.clip; let t = this.t; if (c.schleife) t %= c.dauer; else if (t >= c.dauer) { t = c.dauer; const f = this.beiEnde; this.beiEnde = null; f?.(); }
    const k = this.clip.keys; let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; let u = Math.max(0, Math.min(1, (t - k[i][0]) / (k[i + 1][0] - k[i][0]))); u = u * u * (3 - 2 * u); const f = 1 - Math.exp(-dt * 14);
    for (const [n, o] of Object.entries(this.kn)) { if (!KN[n]) continue; const a = k[i][1][n] || steh[n] || [0, 0, 0], b = k[i + 1][1][n] || steh[n] || [0, 0, 0], g = j => (a[j] || 0) + ((b[j] || 0) - (a[j] || 0)) * u; this._q.setFromEuler(this._e.set(g(0), g(1), g(2))); o.quaternion.slerp(this._q, dt ? f : 1); const p = o.userData.p; if (n === 'Becken') { o.position.x += (p.x + g(3) - o.position.x) * (dt ? f : 1); o.position.y += (p.y + g(4) - o.position.y) * (dt ? f : 1); o.position.z += (p.z + g(5) - o.position.z) * (dt ? f : 1); } }
    this.gruppe.updateMatrixWorld(true); for (const z of this.zonen) z.p.setFromMatrixPosition(this.kn['Zone_' + z.name].matrixWorld);
    if (this.arm?.w > 0.01) { const o = this.kn['Oberarm_' + this.arm.s], h = this.kn['Hand_' + this.arm.s], a = this.punkt(o.name), v = this.punkt(h.name).sub(a).normalize(), z = this.arm.p.clone().sub(a).normalize(), q = new T.Quaternion().setFromUnitVectors(v, z); q.slerp(new T.Quaternion(), 1 - this.arm.w); const w = o.getWorldQuaternion(new T.Quaternion()).premultiply(q); o.quaternion.copy(o.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(w); this.gruppe.updateMatrixWorld(true); }
  }
}
