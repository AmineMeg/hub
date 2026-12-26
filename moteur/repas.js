// Repas notés à la main : ce qui a été mangé, et les protéines si on les connaît. Jamais de calories ni de jugement.
export const MOMENTS = [['matin', 'Petit-déjeuner'], ['midi', 'Déjeuner'], ['collation', 'Collation'], ['soir', 'Dîner']];
export const momentDe = heure => heure < '10:30' ? 'matin' : heure < '15:00' ? 'midi' : heure < '18:30' ? 'collation' : 'soir';
/** Portions courantes et leurs protéines, en grammes, arrondies : [nom, protéines]. */
export const ALIMENTS = [['2 œufs', 13], ['Poulet 150 g', 45], ['Steak haché 125 g', 26], ['Poisson blanc 150 g', 30], ['Saumon 125 g', 25], ['Thon 1 boîte', 25], ['Jambon 2 tranches', 17], ['Whey 30 g', 24], ['Skyr 150 g', 15], ['Fromage blanc 200 g', 15], ['Yaourt', 5], ['Lentilles 200 g', 18], ['Riz 200 g', 5], ['Pâtes 200 g', 10], ['Pommes de terre 200 g', 4], ['Pain 60 g', 5], ['Fromage 30 g', 8], ['Légumes', 2], ['Fruit', 1]];
export const repasDu = (actions, jour) => actions.filter(a => a.type === 'repas' && a.moment && a.jour === jour);
/** Repas les plus souvent notés à ce moment de la journée, le plus récent d'abord à égalité. */
export function habituels(actions, moment, n = 3) {
  const m = new Map();
  actions.forEach((a, i) => { if (a.type !== 'repas' || a.moment !== moment || !a.texte) return; const k = a.texte.toLowerCase(); m.set(k, { texte: a.texte, proteines: a.proteines ?? null, fois: (m.get(k)?.fois ?? 0) + 1, i }); });
  return [...m.values()].sort((a, b) => b.fois - a.fois || b.i - a.i).slice(0, n);
}
/** Ajoute ou retire une portion du texte. Renvoie [texte, présente]. */
export function bascule(texte, nom) {
  const l = texte.split(',').map(x => x.trim()).filter(Boolean), i = l.findIndex(x => x.toLowerCase() === nom.toLowerCase());
  if (i >= 0) l.splice(i, 1); else l.push(nom); return [l.join(', '), i < 0];
}
