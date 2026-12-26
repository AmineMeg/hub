const NOMS = ['Bronze', 'Argent', 'Or', 'Platine', 'Diamant'];
/** Charge estimée pour une répétition maximale (formule d'Epley). */
export const force1 = (charge, reps) => Math.round(charge * (1 + reps / 30) * 10) / 10;
const paliers = (depart, actuel, type) => type === 'reps' ? actuel - depart
  : !depart ? 0 : type === 'temps' ? (1 - actuel / depart) / 0.015 : (actuel / depart - 1) / 0.05;
/** type : 'charge', 'reps' ou 'temps' (plus petit = mieux) */
export function rang(depart, actuel, type) {
  const n = Math.max(0, Math.min(14, Math.floor(paliers(depart, actuel, type) + 1e-6)));
  return { nom: NOMS[Math.floor(n / 3)], palier: n % 3 + 1 };
}
/** Un rang acquis reste acquis : on compare le départ à la meilleure valeur. */
export const rangAcquis = (valeurs, type) => valeurs.length
  ? rang(valeurs[0], type === 'temps' ? Math.min(...valeurs) : Math.max(...valeurs), type) : null;
