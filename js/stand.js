// Spielstand: wie weit man ist (Platz in ETAPPEN, etappen.js; STUFEN = alles geschafft) und die besten Zeiten der Großen.
// Ohne drei.js, damit das Hauptmenü ihn sofort lesen kann.
export const STUFEN = 15;
const STAND = 'requien.stand', BEST = 'requien.', FOLGE = 'requien.folge';
const zahl = k => { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } };
const merke = (k, w) => { try { localStorage.setItem(k, String(w)); } catch (e) { /* ohne Speicher */ } };
// Vor Omen stehen jetzt Kantorin und Küster: wer das alte Ende schon gesehen hat, geht bei der Kantorin weiter
if (zahl(FOLGE) < 2) { if (zahl(STAND) > 3) merke(STAND, 3); merke(FOLGE, 2); }
export const standLesen = () => Math.max(0, Math.min(STUFEN, zahl(STAND)));
export const standMerken = n => { if (n > standLesen()) merke(STAND, n); };
export const bestLesen = (wer = 'omen') => zahl(BEST + wer);
export const bestMerken = (s, wer = 'omen') => merke(BEST + wer, s);
export const alsZeit = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// Welches Ende man zuletzt gewählt hat: 'a' = Aeterna gefällt, 'b' = seinen Platz genommen
export const endeLesen = () => { try { return localStorage.getItem('requien.ende') || ''; } catch (e) { return ''; } };
export const endeMerken = n => merke('requien.ende', n);
