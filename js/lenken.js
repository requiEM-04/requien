// Flugrichtung drehen, ohne Tempo zu verlieren: höchstens rate rad/s zur Richtung (x, z) hin. Gibt den Winkel zurück, der noch fehlte.
// Gemeinsam für den Flug am Seil (zweiseil.js) und den freien Flug danach (steuerung.js)
export const winkel = w => Math.atan2(Math.sin(w), Math.cos(w));
export function lenken(v, x, z, rate, dt) {
  const vh = Math.hypot(v.x, v.z); if (vh < 0.5) return 0;
  const alt = Math.atan2(v.x, v.z), d = winkel(Math.atan2(x, z) - alt), w = alt + Math.max(-rate * dt, Math.min(rate * dt, d));
  v.x = Math.sin(w) * vh; v.z = Math.cos(w) * vh; return Math.abs(d);
}
