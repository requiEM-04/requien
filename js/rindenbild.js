// Rinden-Karte des Riesen (256², kachelbar), einmal beim Laden gerechnet: R = Furche, G = helle Kante, B = Faser-Ton
export function rindenDaten(N = 256) {
  let s = 4711; const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const NU = 7, NV = 3, px = [], py = [], pt = [];
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { px.push((i + 0.18 + 0.64 * z()) / NU); py.push((j + 0.5 * (i % 2) + 0.15 + 0.7 * z()) / NV); pt.push(z()); }
  const f1 = Array.from({ length: 64 }, z), f2 = Array.from({ length: 64 }, z), d = new Uint8Array(N * N * 4), TAU = Math.PI * 2, st = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = y / N, u0 = x / N, u = u0 + 0.012 * Math.sin(v * TAU * 3 + Math.sin(u0 * TAU * 2)) + 0.005 * Math.sin(v * TAU * 9 + u0 * TAU * 5);
    let a = 9, b = 9, t = 0;
    for (let k = 0; k < px.length; k++) { let dx = Math.abs(u - px[k]) % 1, dy = Math.abs(v - py[k]) % 1; dx = Math.min(dx, 1 - dx) * NU; dy = Math.min(dy, 1 - dy) * NV * 0.9; const e = Math.hypot(dx, dy); if (e < a) { b = a; a = e; t = pt[k]; } else if (e < b) b = e; }
    const e = b - a, w = ((u % 1) + 1) % 1 * 64, i = Math.floor(w), h = w - i, faser = (f1[i % 64] * (1 - h) + f1[(i + 1) % 64] * h) * 0.6 + f2[Math.floor(((u * 2 % 1) + 1) % 1 * 64) % 64] * 0.4;
    const ris = st(Math.sin(v * TAU * 5 + faser * 9 + t * 20), 0.86, 1) * st(faser, 0.55, 0.7), k = (y * N + x) * 4;
    d[k] = 255 * Math.min(1, (1 - st(e, 0.04, 0.15)) + ris * 0.45); d[k + 1] = 255 * st(e, 0.12, 0.17) * (1 - st(e, 0.21, 0.3)); d[k + 2] = 255 * (0.5 + (faser - 0.5) * 0.55 + (t - 0.5) * 0.45); d[k + 3] = 255;
  }
  return d;
}
