export const XP = { complete: 80, courte: 50, principale: 40, secondaire: 20, budget: 10, repas: 10, record: 30, journee: 20, boss: 200 };
export const OBJECTIF_SEMAINE = 4;
export const JOKERS_PAR_MOIS = 2;
/** Séances dans l'ordre de la semaine, du lundi au vendredi. */
export const ORDRE = ['hautA', 'basA', 'natation', 'hautB', 'basB'];
/** Passer du niveau n au suivant coûte 200 + 50 n. */
export function niveau(xp) {
  let n = 1, reste = xp;
  while (reste >= 200 + 50 * n) { reste -= 200 + 50 * n; n++; }
  return { n, dans: reste, pour: 200 + 50 * n };
}
export const stade = (xp, aCommence) => !aCommence ? 'oeuf' : xp >= 20000 ? 'final' : xp >= 5000 ? 'ado' : 'bebe';
export const partFaite = s => s.prevues > 0 ? s.faites / s.prevues : 0;
export const compteSeance = s => partFaite(s) >= 0.5;
