// Bildschirm wach halten: mit dem Controller berührt niemand das Handy, es würde mitten im Lauf dunkel und gesperrt.
// Safari erlaubt das erst nach einer Berührung (der Controller zählt nicht), danach auch ohne. Darum bei der ersten Berührung holen.
let soll = false, sperre = null, fragt = false;
async function holen() {
  if (sperre || fragt || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  fragt = true;
  try {
    const s = await navigator.wakeLock.request('screen');
    if (soll) { sperre = s; s.addEventListener('release', () => { if (sperre === s) sperre = null; }); } else s.release().catch(() => {});
  } catch (e) { /* nicht erlaubt: beim nächsten Tippen noch einmal */ }
  fragt = false;
}
export function wachHalten(an) { soll = an; if (an) holen(); else { sperre?.release().catch(() => {}); sperre = null; } }
let frei = false;
for (const typ of ['touchend', 'click']) addEventListener(typ, () => { if (soll || !frei) { frei = true; holen(); } }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (soll) holen(); });
