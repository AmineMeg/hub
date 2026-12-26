// Résumé pour le widget de l'iPhone : le strict nécessaire, sans données de santé ni noms de commerces.
import { ajoute } from './dates.js';
import { matin, objectifJour } from './budget.js';
/** rdv : { jour, heure, titre, genre: 'seance' | 'travail' | 'perso' }. Huit jours d'avance : le widget trie lui-même selon l'heure. */
export function resumeWidget({ jour, heure, eau, budget, rdv, quetes = [], stade = null }) {
  const fin = ajoute(jour, 7), suite = rdv.filter(r => r.heure && r.jour >= jour && r.jour <= fin && !/^anniversaire d/i.test(r.titre)).map(({ jour, heure, titre, genre }) => ({ jour, heure, titre: titre.trim().slice(0, 60), genre }))
    .sort((a, b) => (a.jour + a.heure).localeCompare(b.jour + b.heure)).slice(0, 25);
  let b = null; if (budget) { const m = matin(budget, jour, heure); b = m.attente ? { attente: true } : { mois: Math.round(budget.ops.filter(o => o.jour.startsWith(jour.slice(0, 7)) && o.jour <= jour).reduce((n, o) => n + o.montant, 0)), prevu: budget.plans[jour.slice(0, 7)]?.total ?? null, deja: Math.round(budget.ops.filter(o => o.jour === jour).reduce((n, o) => n + o.montant, 0)), hier: m.hier.total, frais: m.frais, manque: m.manque, ...(m.jour ? { reste: m.jour.reste, depasse: m.jour.mois <= 0, resteMois: m.jour.mois, jours: m.jour.jours, evite: m.jour.non.slice(0, 3).map(x => x.nom.split(/[,(]/)[0].trim()) } : { reste: null, repere: Math.round(objectifJour(budget, jour).montant) }) }; }
  return { v: 1, jour, eau: eau ?? null, budget: b, suite, stade, quetes: quetes.slice(0, 12).map(q => ({ titre: q.titre.slice(0, 60), fait: !!q.fait })) };
}
