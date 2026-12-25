// Spielstand: wie weit man ist (0 Siedlung, 1 bis 3 die drei Requien, 4 geschafft) und die beste Zeit gegen Omen.
// Ohne drei.js, damit das Hauptmenü ihn sofort lesen kann.
export const STUFEN = 4;
const STAND = 'requien.stand', BEST = 'requien.omen';
const zahl = k => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } };
const merke = (k, w) => { try { localStorage.setItem(k, String(w)); } catch (e) { /* ohne Speicher */ } };
export const standLesen = () => Math.max(0, Math.min(STUFEN, zahl(STAND)));
export const standMerken = n => { if (n > standLesen()) merke(STAND, n); };
export const bestLesen = () => zahl(BEST);
export const bestMerken = s => merke(BEST, s);
export const alsZeit = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
