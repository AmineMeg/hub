// Un journal = une action JSON par ligne. Chaque appareil n'écrit que dans le sien.
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const valide = a => a && typeof a === 'object' && a.id && a.t && a.type && JOUR.test(a.jour);
export function lire(texte) {
  const actions = []; let erreurs = 0;
  for (const ligne of texte.split(/\r?\n/)) {
    if (!ligne.trim()) continue;
    try { const a = JSON.parse(ligne); if (valide(a)) actions.push(a); else erreurs++; } catch { erreurs++; }
  }
  return { actions, erreurs };
}
export const ecrire = actions => actions.map(a => JSON.stringify(a)).join('\n') + '\n';
const compare = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
/** Réunit les journaux : sans doublon, annulations appliquées, dans un ordre identique partout. */
export function fusionner(listes) {
  const parId = new Map();
  for (const a of listes.flat()) if (!parId.has(a.id)) parId.set(a.id, a);
  const toutes = [...parId.values()];
  const annulees = new Set(toutes.filter(a => a.type === 'annule').map(a => a.cible));
  return toutes.filter(a => a.type !== 'annule' && !annulees.has(a.id))
    .sort((a, b) => compare(a.t, b.t) || compare(a.id, b.id));
}
