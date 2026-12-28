// Holzbau: Bohlenstege um Stämme, Hängebrücken, Häuser mit Schindeldach und Nester am Stamm. Daraus bauen die Jäger im Wald (wald.js) und die
// Menschen in der Naht (naht.js). platz = Liste der Stämme [x, z, r], umfang(r, y) = Halbmesser auf Höhe y. Maße in m
import * as T from 'drei';
import { festeSaeule, festerQuader } from './physik.js?v=r0.6';

const V = (x, y, z) => new T.Vector3(x, y, z);

export function holzbau({ B, S, lichter, rnd, zw, welt, stege, platz, umfang, laterne }) {
  // Bohlen rund um einen Stamm, Streben darunter, Geländer mit Lücken (offen = Winkel), Laternen in den Winkeln lampen
  const rundsteg = (i, y, lampen, tief = 7.5, offen = []) => { const [x, z, r] = platz[i], ri = umfang(r, y) * 0.93, ra = r + tief, N = Math.round(ra * 2), Q = (w, d, h) => [x + Math.cos(w) * d, h, z + Math.sin(w) * d];
    const auf = w => offen.some(o => Math.abs(Math.atan2(Math.sin(w - o), Math.cos(w - o))) < 4.2 / ra);
    for (let i = 0; i < N; i++) { const a = -i / N * 6.283, b = -(i + 0.95) / N * 6.283, c = -(i + 1) / N * 6.283, v = zw(0.84, 1.12), t = [0.5 * v, 0.5 * v, 0.5 * v], rr = ra + zw(-0.18, 0.1);
      B.flaeche(S.holz, [Q(a, ri, y), Q(a, rr, y), Q(b, rr, y), Q(b, ri, y)], t); B.flaeche(S.holz, [Q(b, ri, y - 0.35), Q(b, rr, y - 0.35), Q(a, rr, y - 0.35), Q(a, ri, y - 0.35)], [0.36, 0.36, 0.36]); B.flaeche(S.holz, [Q(a, rr, y - 0.35), Q(b, rr, y - 0.35), Q(b, rr, y), Q(a, rr, y)], t, 0.6);
      if (i % 3 === 0) { B.balken(S.holz, V(...Q(a, ra - 0.7, y - 0.35)), V(...Q(a, ri, y - tief * 1.15)), 0.46); B.balken(S.holz, V(...Q(a, ri + tief * 0.45, y - 0.4)), V(...Q(a, ri, y - tief * 0.62)), 0.3); }
      if (!auf(a)) { B.balken(S.holz, V(...Q(a, ra - 0.25, y)), V(...Q(a, ra - 0.25, y + 1.15)), 0.13); if (!auf(c)) for (const h of [0.55, 1.08]) B.balken(S.holz, V(...Q(a, ra - 0.25, y + h)), V(...Q(c, ra - 0.25, y + h)), 0.07); } }
    for (const d of [ra - 1.2, ri + 1.4]) for (let i = 0; i < N; i++) B.balken(S.holz, V(...Q(-i / N * 6.283, d, y - 0.5)), V(...Q(-(i + 1) / N * 6.283, d, y - 0.5)), 0.24, 0.3, { ton: [0.4, 0.4, 0.4] });
    festeSaeule(welt, V(x, y - 0.17, z), 0.17, ra); stege.push({ x, z, y, r: ra });
    for (const w of lampen) laterne(x + Math.cos(w) * (ra - 0.7), y, z + Math.sin(w) * (ra - 0.7)); return ra; };
  // Hängebrücke zwischen zwei Rundstegen; bis < 1 = abgerissen, das Ende hängt hinunter
  const bruecke = (i, j, y, ra, rb, bis = 1, br = 1.5) => { const [x0, z0] = platz[i], [x1, z1] = platz[j], l0 = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l0, dz = (z1 - z0) / l0, l = l0 - ra - rb + 0.5, ax = x0 + dx * (ra - 0.25), az = z0 + dz * (ra - 0.25), n = Math.round(l / 0.62), nb = Math.round(n * bis), qx = -dz, qz = dx;
    const hoehe = u => y - 0.09 - (bis === 1 ? 0.5 * Math.sin(u * Math.PI) ** 2 * 0.4 : 0.9 * (u / bis) ** 2 * 0.5), G = [[], []];
    for (let k = 0; k <= nb; k++) { const u = k / n, m = V(ax + dx * l * u, hoehe(u), az + dz * l * u), t = zw(0.4, 0.56), b = br - 0.07 + zw(-0.06, 0.06);
      if (rnd() > 0.04) B.balken(S.holz, V(m.x - qx * b, m.y, m.z - qz * b), V(m.x + qx * b, m.y + zw(-0.03, 0.03), m.z + qz * b), 0.52, 0.09, { ton: [t, t, t] });
      if (k % 2 === 0) for (const s of [0, 1]) { const c = s ? 1 : -1, h = V(m.x + qx * (br - 0.03) * c, m.y + 1.1, m.z + qz * (br - 0.03) * c); G[s].push(h); if (k % 4 === 0) B.balken(S.seil, V(h.x, m.y, h.z), h, 0.045); } }
    for (const g of G) if (g.length > 1) B.rohr(S.seil, g, 0.06, { seiten: 4 });
    if (bis < 1) { let p = V(ax + dx * l * bis, hoehe(bis), az + dz * l * bis); for (let k = 0; k < 14; k++) { const t = zw(0.38, 0.54), q = V(p.x + dx * 0.12, p.y - 0.62, p.z + dz * 0.12), dreh = zw(-0.3, 0.3); if (rnd() > 0.15) B.balken(S.holz, V(q.x - qx * br, q.y - dreh, q.z - qz * br), V(q.x + qx * br, q.y + dreh, q.z + qz * br), 0.09, 0.48, { ton: [t, t, t] }); p = q; } }
    const L = l * bis; festerQuader(welt, V(ax + dx * L / 2, y - 0.2, az + dz * L / 2), V(br + 0.05, 0.12, L / 2), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.atan2(dx, dz))); };
  // Haus: Wände aus Bohlen, Fachwerk, steiles Schindeldach mit Überstand. Tür und Fenster in Menschengröße. gier = Richtung der Tür
  const haus = (x, y, z, gier, b = 6, t = 5, h = 3.4) => { const m = new T.Matrix4().makeRotationY(gier).setPosition(x, y, z), P = (a, c, d) => V(a, c, d).applyMatrix4(m), Q = (a, c, d) => { const v = P(a, c, d); return [v.x, v.y, v.z]; }, D = [0.34, 0.34, 0.34];
    B.quader(S.holz, new T.Matrix4().makeRotationY(gier).setPosition(x, y + h / 2, z), b / 2, h / 2, t / 2, { fase: 0.06, ton: [0.46, 0.45, 0.44] });
    for (const s of [-1, 1]) for (const f of [-1, 1]) B.balken(S.holz, P(s * b / 2, 0, f * t / 2), P(s * b / 2, h + 0.1, f * t / 2), 0.26, 0.26, { ton: D });
    for (const c of h > 4.6 ? [0.12, h * 0.52, h] : [0.12, h]) for (const f of [-1, 1]) { B.balken(S.holz, P(-b / 2, c, f * t / 2), P(b / 2, c, f * t / 2), 0.2, 0.22, { ton: D }); B.balken(S.holz, P(f * b / 2, c, -t / 2), P(f * b / 2, c, t / 2), 0.2, 0.22, { ton: D }); }
    const g = h + b * 0.62, o = 0.75, N = Math.round(b * 1.1); for (const s of [-1, 1]) for (let k = 0; k < N; k++) { const u0 = k / N, u1 = Math.min(1, (k + 1.12) / N), x0 = s * (b / 2 + o) * (1 - u0), x1 = s * (b / 2 + o) * (1 - u1), y0 = h - 0.5 + (g - h + 0.5) * u0 + 0.12, y1 = h - 0.5 + (g - h + 0.5) * u1, d = t / 2 + o, p = [Q(x0, y0, d), Q(x0, y0, -d), Q(x1, y1, -d), Q(x1, y1, d)], v = zw(0.42, 0.56), w = [v, v, v]; B.flaeche(S.dach, s > 0 ? p : p.reverse(), w); const q = [Q(x0, y0 - 0.12, d), Q(x0, y0 - 0.12, -d), Q(x0, y0, -d), Q(x0, y0, d)]; B.flaeche(S.dach, s > 0 ? q : q.reverse(), w, 0.5); }
    for (const f of [-1, 1]) { const p = [Q(-b / 2, h, f * t / 2), Q(b / 2, h, f * t / 2), Q(0, g - 0.25, f * t / 2)]; B.flaeche(S.holz, f > 0 ? p : p.reverse(), [0.42, 0.41, 0.4]); for (const s of [-1, 1]) B.balken(S.holz, P(s * (b / 2 + o), h - 0.55, f * (t / 2 + o)), P(0, g + 0.05, f * (t / 2 + o)), 0.16, 0.26, { ton: D }); }
    const tafel = (a, c, br, ho, z, stoff, ton) => B.flaeche(stoff, [Q(a - br / 2, c, z), Q(a + br / 2, c, z), Q(a + br / 2, c + ho, z), Q(a - br / 2, c + ho, z)], ton), v = t / 2 + 0.05;
    const fenster = (a, c) => { tafel(a, c, 0.95, 1.05, v, S.fenster); for (const q of [[a, c, a, c + 1.05], [a - 0.5, c + 0.52, a + 0.5, c + 0.52], [a - 0.52, c - 0.02, a - 0.52, c + 1.1], [a + 0.52, c - 0.02, a + 0.52, c + 1.1], [a - 0.6, c + 1.1, a + 0.6, c + 1.1], [a - 0.6, c - 0.04, a + 0.6, c - 0.04]]) B.balken(S.holz, P(q[0], q[1], v + 0.03), P(q[2], q[3], v + 0.03), 0.09, 0.09, { ton: D }); };
    tafel(-b * 0.22, 0, 1.15, 2.15, v, S.dunkel, [0.26, 0.26, 0.26]); for (const [a, c] of [[-b * 0.22 - 0.63, 1.1], [-b * 0.22 + 0.63, 1.1]]) B.balken(S.holz, P(a, 0, v), P(a, 2.25, v), 0.13, 0.13, { ton: D }); B.balken(S.holz, P(-b * 0.22 - 0.75, 2.25, v), P(-b * 0.22 + 0.75, 2.25, v), 0.16, 0.16, { ton: D });
    fenster(b * 0.22, 1.05); if (h > 4.6) { fenster(-b * 0.22, h * 0.52 + 0.85); fenster(b * 0.22, h * 0.52 + 0.85); }
    lichter.laterne(P(b * 0.22, 1.5, t / 2 + 0.8), 7, 0.9); festerQuader(welt, V(x, y + h / 2 + 0.5, z), V(b / 2, h / 2 + 0.5, t / 2), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), gier)); };
  // Haus am Stamm i in Richtung w auf Höhe y: eigenes Deck auf Streben, wie ein Schwalbennest
  const nest = (i, w, y, b = 5, t = 4, h = 3.2) => { const [x, z, r] = platz[i], q = umfang(r, y), c = Math.cos(w), s = Math.sin(w), d = q + t / 2 - 0.5, gier = Math.atan2(c, s), m = new T.Matrix4().makeRotationY(gier).setPosition(x + c * (d + 0.9), y - 0.18, z + s * (d + 0.9)), P = (a, e, f) => V(a, e, f).applyMatrix4(m);
    B.quader(S.holz, m, b / 2 + 0.9, 0.18, t / 2 + 1.3, { fase: 0.05, ohne: '', ton: [0.44, 0.44, 0.44] }); festerQuader(welt, V(x + c * (d + 0.9), y - 0.18, z + s * (d + 0.9)), V(b / 2 + 0.9, 0.18, t / 2 + 1.3), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), gier));
    for (const a of [-1, 1]) { B.balken(S.holz, P(a * b * 0.42, -0.2, t / 2 + 0.9), P(a * b * 0.3, -t * 1.25, -t / 2 - 1), 0.34); B.balken(S.holz, P(a * (b / 2 + 0.75), 0.18, t / 2 + 1.15), P(a * (b / 2 + 0.75), 1.25, t / 2 + 1.15), 0.12); }
    B.balken(S.holz, P(-b / 2 - 0.75, 1.2, t / 2 + 1.15), P(b / 2 + 0.75, 1.2, t / 2 + 1.15), 0.08); haus(x + c * d, y, z + s * d, gier, b, t, h); };
  return { rundsteg, bruecke, haus, nest };
}
