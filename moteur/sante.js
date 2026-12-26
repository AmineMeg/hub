import { lundi } from './dates.js';
import { prevues } from './seances.js';
/** « Natation en piscine 2 500 m », « Musculation traditionnelle »… : titre écrit par le raccourci de l'iPhone. */
export function lireEntrainement({ titre, dureeMin }) {
  const genre = /natation|\bswim|\bnage/i.test(titre) ? 'natation' : /muscu|strength|\bforce\b|\bgym/i.test(titre) ? 'gym' : null; if (!genre) return null;
  const m = titre.match(/(\d[\d\s\u00a0\u202f]*(?:[.,]\d+)?)\s*(km|m)\b/i), n = m && parseFloat(m[1].replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')) * (m[2].toLowerCase() === 'km' ? 1000 : 1);
  return genre === 'gym' ? { genre, minutes: dureeMin } : { genre, metres: Math.round(n ?? 0), minutes: dureeMin };
}
const genreDe = a => a.seance === 'natation' ? 'natation' : 'gym', cle = a => `${a.jour}|${genreDe(a)}`;
/** Séances à ajouter depuis l'agenda Santé. L'identifiant vient de l'événement : deux appareils créent la même. */
export function depuisSante(evs, actions, aujourdhui) {
  const debut = actions.filter(a => !a.auto).reduce((m, a) => a.jour < m ? a.jour : m, aujourdhui), pris = new Set(actions.filter(a => a.type === 'seance').map(cle)), r = [];
  for (const ev of [...evs].sort((a, b) => (a.jour + a.heure).localeCompare(b.jour + b.heure))) {
    const w = lireEntrainement(ev); if (!w || ev.jour < debut || pris.has(`${ev.jour}|${w.genre}`)) continue;
    const base = { id: `sante-${ev.jour}-${w.genre}`, type: 'seance', jour: ev.jour, source: 'sante', minutes: Math.round(w.minutes) }; let a = null;
    if (w.genre === 'natation') { if (w.metres >= 1250) a = { ...base, seance: 'natation', faites: Math.min(w.metres, 2500), prevues: 2500, metres: w.metres, secondes: Math.round(w.minutes * 60) }; }
    else if (w.minutes >= 25) {
      const gym = prevues(lundi(ev.jour), [...actions, ...r], ev.jour, debut).filter(s => s.seance !== 'natation' && s.etat !== 'faite'), s = gym.find(x => x.jour === ev.jour) ?? gym[0];
      if (s) a = { ...base, seance: s.seance, faites: w.minutes >= 50 ? 9 : 5, prevues: 9 };
    }
    if (a) { r.push(a); pris.add(cle(a)); }
  }
  return r;
}
/** Une séance notée dans le hub remplace celle de la montre du même jour. */
export function sansDoublonSante(actions) {
  const notees = new Set(actions.filter(a => a.type === 'seance' && a.source !== 'sante').map(cle));
  return actions.filter(a => !(a.type === 'seance' && a.source === 'sante' && notees.has(cle(a))));
}
