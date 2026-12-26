import { ajoute, jourSemaine } from './dates.js';
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const deux = n => String(n).padStart(2, '0');
function date(j, m, an, aujourdhui) {
  const essai = a => { const d = new Date(Date.UTC(a, m - 1, j)); return d.getUTCMonth() === m - 1 && d.getUTCDate() === j ? d.toISOString().slice(0, 10) : null; };
  if (an) return essai(an < 100 ? 2000 + an : an);
  const a = +aujourdhui.slice(0, 4), r = essai(a); return r && r >= aujourdhui ? r : essai(a + 1);
}
/** « Dentiste jeudi 18h, rappel 1h avant » vers un événement, ou null si la date ou le titre manque. */
export function comprendre(texte, aujourdhui) {
  let t = ` ${texte.replace(/’/g, "'")} `, jour = null, heure = null, rappelMin = null, m;
  const prend = re => { m = t.match(re); if (m) t = t.replace(m[0], ' '); return m; };
  if (prend(/,?\s*rappel\s+(\d+)\s*(h|min)\w*(?:\s+avant)?/i)) rappelMin = +m[1] * (m[2].toLowerCase() === 'h' ? 60 : 1);
  if (prend(/\saprès-demain(?=[\s,])/i)) jour = ajoute(aujourdhui, 2);
  else if (prend(/\sdemain(?=[\s,])/i)) jour = ajoute(aujourdhui, 1);
  else if (prend(/\saujourd'hui(?=[\s,])/i)) jour = aujourdhui;
  else if (prend(/\s(?:le\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=[\s,])/i)) jour = date(+m[1], +m[2], m[3] && +m[3], aujourdhui);
  else if (prend(new RegExp(`\\s(?:le\\s+)?(\\d{1,2})(?:er)?\\s+(${MOIS.join('|')})(?:\\s+(\\d{4}))?(?=[\\s,])`, 'i'))) jour = date(+m[1], MOIS.indexOf(m[2].toLowerCase()) + 1, m[3] && +m[3], aujourdhui);
  else if (prend(new RegExp(`\\s(${JOURS.join('|')})(?=[\\s,])`, 'i'))) jour = ajoute(aujourdhui, (JOURS.indexOf(m[1].toLowerCase()) - jourSemaine(aujourdhui) + 6) % 7 + 1);
  if (prend(/\s(?:à\s+)?([01]?\d|2[0-3])\s*[h:]\s*([0-5]\d)?(?=[\s,])/i)) heure = `${deux(m[1])}:${m[2] ?? '00'}`;
  const titre = t.replace(/\s+/g, ' ').replace(/^[\s,]+|[\s,]+$/g, '');
  return jour && titre ? { titre: titre[0].toUpperCase() + titre.slice(1), jour, heure, rappelMin } : null;
}
