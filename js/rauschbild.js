// Rausch-Karte (v0.10): ein kachelbares Bild, einmal beim Laden gerechnet, das alle Stoffe teilen. Ersetzt teures Rauschen je Pixel.
// R = weiche Flecken (vier Lagen), G = Wolken-Ballen (runde Kuppen in drei Größen), B = feines Korn, A = grobe Flecken.
import * as T from 'drei';

const N = 256;
let karte = null;

function gitter(saat, n) {
  let s = saat; const w = new Float32Array(n * n);
  for (let i = 0; i < w.length; i++) { s = (s * 16807) % 2147483647; w[i] = s / 2147483647; }
  return w;
}
// weiches Rauschen auf einem n×n-Gitter, läuft an den Rändern nahtlos weiter
function weich(w, n, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = ((xi % n) + n) % n, b = (a + 1) % n, c = ((yi % n) + n) % n, d = (c + 1) % n;
  return (w[c * n + a] * (1 - fx) + w[c * n + b] * fx) * (1 - fy) + (w[d * n + a] * (1 - fx) + w[d * n + b] * fx) * fy;
}
// Kuppen: Abstand zum nächsten Zufallspunkt je Zelle, als Halbkugel
function kuppen(px, py, n, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let best = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = ((xi + i) % n + n) % n, c = ((yi + j) % n + n) % n, k = c * n + a;
    const dx = xi + i + px[k] - x, dy = yi + j + py[k] - y, r = 0.62 + 0.5 * px[(k * 7 + 3) % px.length];
    const d2 = (dx * dx + dy * dy) / (r * r);
    if (d2 < 1) best = Math.max(best, Math.sqrt(1 - d2) * r);
  }
  return Math.min(1, best);
}

export function rauschKarte() {
  if (karte) return karte;
  const f4 = gitter(11, 4), f8 = gitter(23, 8), f16 = gitter(37, 16), f32 = gitter(51, 32), f128 = gitter(77, 128);
  const lagen = [[5, gitter(91, 5), gitter(17, 5), 0.62], [11, gitter(133, 11), gitter(29, 11), 0.27], [23, gitter(171, 23), gitter(43, 23), 0.11]];
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, k = (y * N + x) * 4;
    const w8 = weich(f8, 8, u * 8, v * 8), w16 = weich(f16, 16, u * 16, v * 16), w32 = weich(f32, 32, u * 32, v * 32);
    d[k] = 255 * (weich(f4, 4, u * 4, v * 4) * 0.42 + w8 * 0.3 + w16 * 0.18 + w32 * 0.1);
    let b = 0; for (const [n, px, py, g] of lagen) b += kuppen(px, py, n, u * n, v * n) * g;
    d[k + 1] = 255 * Math.min(1, b);
    d[k + 2] = 255 * weich(f128, 128, u * 128, v * 128);
    d[k + 3] = 255 * (w8 * 0.6 + w16 * 0.4);
  }
  karte = new T.DataTexture(d, N, N, T.RGBAFormat, T.UnsignedByteType);
  karte.wrapS = karte.wrapT = T.RepeatWrapping;
  karte.magFilter = T.LinearFilter; karte.minFilter = T.LinearMipmapLinearFilter; karte.generateMipmaps = true; karte.anisotropy = 4;
  karte.needsUpdate = true;
  return karte;
}
