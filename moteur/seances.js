import { ajoute } from './dates.js';
import { ORDRE, compteSeance } from './regles.js';
import { planning } from './etat.js';
const e = (id, nom, pas = 2.5) => ({ id, nom, series: 3, min: 8, max: 12, pas });
export const PROGRAMME = {
  hautA: { nom: 'Haut A', heure: '07:00', exercices: [e('couche', 'Développé couché'), e('rowing', 'Rowing'), e('epaules', 'Développé épaules'), e('tirage', 'Tirage vertical')] },
  basA: { nom: 'Bas A', heure: '07:00', exercices: [e('squat', 'Squat', 5), e('roumain', 'Soulevé de terre roumain', 5), e('legcurl', 'Leg curl')] },
  natation: { nom: 'Natation', heure: '12:15', distance: 2500, exercices: [] },
  hautB: { nom: 'Haut B', heure: '12:15', exercices: [e('incline', 'Développé incliné'), e('tractions', 'Tractions'), e('poulie', 'Rowing poulie'), e('laterales', 'Élévations latérales', 1)] },
  basB: { nom: 'Bas B', heure: '07:00', exercices: [e('presse', 'Presse', 5), e('fentes', 'Fentes'), e('hipthrust', 'Hip thrust', 5)] },
};
/** Séances d'une semaine, sans celles prévues avant « debut » (première utilisation). Une séance ratée glisse au prochain jour libre, une par jour, jusqu'à dimanche. */
export function prevues(semaine, actions, aujourdhui, debut = semaine) {
  const fin = ajoute(semaine, 6), plan = planning(semaine, actions);
  const faites = new Map(actions.filter(a => a.type === 'seance' && compteSeance(a) && a.jour >= semaine && a.jour <= fin).map(a => [a.seance, a.jour]));
  const heures = {};
  for (const a of actions) if (a.type === 'deplacer' && a.semaine === semaine && a.heure) heures[a.seance] = a.heure;
  const liste = ORDRE.map(seance => {
    const heure = heures[seance] ?? PROGRAMME[seance].heure;
    if (faites.has(seance)) return { seance, heure, jour: faites.get(seance), etat: 'faite' };
    return { seance, heure, jour: plan[seance], etat: plan[seance] < aujourdhui ? 'ratee' : 'prevue' };
  }).filter(s => s.etat === 'faite' || s.jour >= debut);
  const pris = new Set(liste.filter(s => s.etat !== 'ratee').map(s => s.jour));
  for (const s of liste.filter(s => s.etat === 'ratee')) {
    for (let j = aujourdhui > semaine ? aujourdhui : semaine; j <= fin; j = ajoute(j, 1)) {
      if (!pris.has(j)) { pris.add(j); s.jour = j; s.etat = 'rattrapage'; break; }
    }
  }
  return liste;
}
/** Objectif suivant : 12 répétitions partout font monter la charge, sinon une répétition de plus. */
export function prochaineCharge(series, pas) {
  if (!series.length) return null;
  const { charge } = series[0], pire = Math.min(...series.map(s => s.reps));
  return pire >= 12 ? { charge: charge + pas, reps: 8 } : { charge, reps: pire + 1 };
}
