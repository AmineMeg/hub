import { PROGRAMME } from './seances.js';
const G = { couche: ['pecs', 'triceps', 'epaules'], incline: ['pecs', 'epaules', 'triceps'], epaules: ['epaules', 'triceps'], laterales: ['epaules'], rowing: ['dos', 'biceps'], tirage: ['dos', 'biceps'], tractions: ['dos', 'biceps'], poulie: ['dos', 'biceps'],
  squat: ['quadriceps', 'fessiers'], presse: ['quadriceps', 'fessiers'], fentes: ['quadriceps', 'fessiers', 'ischios'], roumain: ['ischios', 'fessiers', 'lombaires'], legcurl: ['ischios'], hipthrust: ['fessiers', 'ischios'] };
export const MUSCLES = { pecs: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', lombaires: 'Lombaires', fessiers: 'Fessiers', quadriceps: 'Quadriceps', ischios: 'Ischios' };
const HEURES = { epaules: 48, biceps: 48, triceps: 48 };
const quand = a => { const t = new Date(a.t), midi = new Date(`${a.jour}T12:00`); return Math.abs(t - midi) < 864e5 ? +t : +midi; };
/** Récupération estimée de chaque muscle, de 0 à 1 (48 h ou 72 h selon la taille). null : jamais travaillé, donc inconnu. */
export function recuperation(actions, maintenant) {
  const der = {}, note = (m, t) => { der[m] = Math.max(der[m] ?? 0, t); }, notees = new Set(actions.filter(a => a.type === 'serie').map(a => a.sess));
  for (const a of actions) {
    if (a.type === 'serie') for (const m of G[a.exo] ?? []) note(m, quand(a));
    else if (a.type === 'seance' && !(a.sess && notees.has(a.sess))) for (const m of a.seance === 'natation' ? ['dos', 'epaules'] : (PROGRAMME[a.seance]?.exercices ?? []).flatMap(x => G[x.id])) note(m, quand(a));
  }
  return Object.fromEntries(Object.keys(MUSCLES).map(m => [m, der[m] ? Math.max(0, Math.min(1, (maintenant - der[m]) / 36e5 / (HEURES[m] ?? 72))) : null]));
}
export const BOUTEILLE = 150, VERRE = 25; // en cl
/** Bouteille en cours, tous jours confondus. Chaque niveau noté compte ce qui a été bu depuis le précédent, au jour où on le note.
 *  Un niveau validé ne remonte jamais. Un niveau 0 finit la bouteille et la suivante est pleine ; `neuve` repart d'une pleine sans rien compter. */
export function bouteille(actions) {
  let reste = BOUTEILLE, dernier = null; const bu = {}, finies = {};
  for (const a of actions) {
    if (a.type !== 'bouteille') continue; dernier = a; if (a.neuve) { reste = BOUTEILLE; continue; }
    const n = Math.max(0, Math.min(reste, a.reste)); bu[a.jour] = (bu[a.jour] ?? 0) + reste - n; reste = n;
    if (n === 0) { finies[a.jour] = (finies[a.jour] ?? 0) + 1; reste = BOUTEILLE; }
  }
  return { reste, bu, finies, dernier };
}
/** Suivi noté à la main, eau en cl (les anciens verres comptent 25 cl). Eau et protéines s'additionnent, sommeil et énergie gardent la dernière valeur. null : rien noté. */
export function mesures(actions, jour) {
  const r = { eau: null, proteines: null, sommeil: null, energie: null };
  for (const a of actions) if (a.type === 'mesure' && a.jour === jour && a.cle in r) r[a.cle] = ['eau', 'proteines'].includes(a.cle) ? Math.max(0, (r[a.cle] ?? 0) + a.valeur * (a.cle === 'eau' ? VERRE : 1)) : a.valeur;
  for (const a of actions) if (a.type === 'repas' && a.jour === jour && a.proteines) r.proteines = (r.proteines ?? 0) + a.proteines;
  const b = bouteille(actions).bu[jour]; if (b !== undefined) r.eau = (r.eau ?? 0) + b;
  return r;
}
/** Dernières valeurs envoyées par la montre pour ce jour. Absente : pas de clé. */
export const montreDu = (actions, jour, direct = null) => ({ ...Object.fromEntries(actions.filter(a => a.type === 'montre' && a.jour === jour).map(a => [a.cle, a.valeur])), ...(direct?.jours?.[jour] ?? {}) });
/** Détail d'une séance faite : charges par exercice, ou distance, temps et allure. */
export function detail(seance, actions) {
  const s = actions.filter(a => a.type === 'serie' && a.sess && a.sess === seance.sess), exos = PROGRAMME[seance.seance]?.exercices ?? [];
  return { minutes: seance.minutes ?? null, metres: seance.metres ?? null, secondes: seance.secondes ?? null, allure: seance.metres && seance.secondes ? Math.round(seance.secondes / seance.metres * 100) : null,
    exercices: exos.map(x => ({ nom: x.nom, series: s.filter(a => a.exo === x.id).sort((a, b) => a.n - b.n).map(a => ({ charge: a.charge, reps: a.reps })) })).filter(x => x.series.length) };
}
/** Clics répétés sur « Bouteille finie » : personne ne vide deux bouteilles en une minute. */
export const doubleFinie = (actions, bouton, maintenant) => { const d = bouteille(actions).dernier, age = d ? maintenant - new Date(d.t) : -1; return bouton === 'finie' && !d?.neuve && d?.reste === 0 && age >= 0 && age < 6e4; };
