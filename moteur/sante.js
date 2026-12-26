import { lundi, jourLocal } from './dates.js';
import { prevues } from './seances.js';
/** Nombre qui suit un mot : « 7,5 », « 8 400 », « 7:30 » (heures et minutes). */
function nombre(titre, mot) {
  const m = titre.match(new RegExp(`(?:^|[\\s,;])${mot}\\s*[:=]?\\s*(\\d{1,3}(?:[\\s\\u00a0\\u202f]\\d{3})+(?!\\d)|\\d+)(?:([.,])(\\d+)|:(\\d{2}))?`, 'i')); if (!m) return null;
  return +m[1].replace(/\D/g, '') + (m[3] ? +`0.${m[3]}` : 0) + (m[4] ? +m[4] / 60 : 0);
}
const BORNES = { sommeil: [1, 16], vfc: [5, 300], repos: [25, 150], pas: [1, 100000], profond: [0.05, 8], paradoxal: [0.05, 8] };
/** « Bilan sommeil 7,5 vfc 52 repos 54 pas 8400 » : seules les valeurs présentes et plausibles comptent, un zéro vaut « pas de donnée ». */
export function lireBilan({ titre }) {
  if (!/^\s*bilan\b/i.test(titre)) return null; const r = {};
  for (const [cle, [min, max]] of Object.entries(BORNES)) { let v = nombre(titre, cle); if (cle === 'sommeil' && v >= 60 && v <= 960) v /= 60; if (v !== null && v >= min && v <= max) r[cle] = Math.round(v * 100) / 100; }
  return r;
}
/** Valeurs du jour à ajouter au journal. Plusieurs bilans le même jour : le plus tardif l'emporte. */
export function depuisBilans(evs, actions) {
  const jours = {}, connu = {}; for (const a of actions) if (a.type === 'montre') connu[`${a.jour}|${a.cle}`] = a.valeur;
  for (const ev of [...evs].sort((a, b) => (a.jour + (a.heure ?? '')).localeCompare(b.jour + (b.heure ?? '')))) { const b = lireBilan(ev); if (b) Object.assign(jours[ev.jour] ??= {}, b); }
  return Object.entries(jours).flatMap(([jour, b]) => Object.entries(b).filter(([cle, v]) => connu[`${jour}|${cle}`] !== v).map(([cle, valeur]) => ({ id: `montre-${jour}-${cle}-${valeur}`, type: 'montre', jour, cle, valeur, auto: true })));
}
/** Export JSON de l'app « Health Data Export » : valeurs par jour. null si ce n'en est pas un (envoi d'essai, autre fichier). */
export function lireExport(d) {
  if (!Array.isArray(d?.metrics) || !d.export_date || d.test) return null;
  const jours = {}, met = (jour, cle, v) => { const [min, max] = BORNES[cle]; if (v >= min && v <= max) (jours[jour] ??= {})[cle] = Math.round(v * 100) / 100; };
  const points = nom => (d.metrics.find(m => m.id === 'HKQuantityTypeIdentifier' + nom)?.data_points ?? []).map(p => ({ t: new Date(p.start_date), v: +p.value, source: p.source?.name ?? '' }));
  // Une somme par source, puis la plus grande : la montre et l'iPhone ne s'additionnent jamais.
  const pas = {}; for (const p of points('StepCount')) { const s = pas[jourLocal(p.t)] ??= {}; s[p.source] = (s[p.source] ?? 0) + p.v; }
  for (const [j, s] of Object.entries(pas)) met(j, 'pas', Math.round(Math.max(...Object.values(s))));
  for (const p of points('RestingHeartRate').sort((a, b) => a.t - b.t)) met(jourLocal(p.t), 'repos', Math.round(p.v));
  // Sommeil rattaché au jour du réveil, siestes comprises, une seule source par jour.
  const nuits = {}; for (const s of d.sleep_summaries ?? []) { const l = (nuits[jourLocal(new Date(s.session_end))] ??= {}); (l[s.source?.name ?? ''] ??= []).push(s); }
  const vfc = points('HeartRateVariabilitySDNN'), h = (l, k) => l.reduce((n, s) => n + (+s[k] || 0), 0) / 3600;
  for (const [j, l] of Object.entries(nuits)) {
    const s = Object.values(l).sort((a, b) => h(b, 'total_sleep_seconds') - h(a, 'total_sleep_seconds'))[0], nuit = [...s].sort((a, b) => b.total_sleep_seconds - a.total_sleep_seconds)[0];
    met(j, 'sommeil', h(s, 'total_sleep_seconds')); met(j, 'profond', h(s, 'deep_seconds')); met(j, 'paradoxal', h(s, 'rem_seconds'));
    const v = vfc.filter(p => p.t >= new Date(nuit.session_start) && p.t <= new Date(nuit.session_end)).map(p => p.v); if (v.length) met(j, 'vfc', Math.round(v.reduce((a, b) => a + b) / v.length)); // la nuit seulement, pour comparer un jour à l'autre
  }
  return Object.keys(jours).length || d.workouts?.length ? { date: d.export_date, jours, seances: d.workouts?.length ?? 0 } : null; // un envoi vide n'efface rien
}
/** Jours terminés à écrire dans le journal. Le jour en cours change toute la journée : il reste hors du journal. */
export const depuisExport = (x, actions, aujourdhui) => { const connu = {}; for (const a of actions) if (a.type === 'montre') connu[`${a.jour}|${a.cle}`] = a.valeur;
  return Object.entries(x.jours).filter(([j]) => j < aujourdhui).flatMap(([jour, b]) => Object.entries(b).filter(([cle, v]) => connu[`${jour}|${cle}`] !== v).map(([cle, valeur]) => ({ id: `montre-${jour}-${cle}-${valeur}`, type: 'montre', jour, cle, valeur, auto: true }))); };
/** « Natation en piscine 2 500 m », « Musculation traditionnelle »… : titre écrit par le raccourci de l'iPhone. */
export function lireEntrainement({ titre, dureeMin }) {
  if (/^\s*bilan\b/i.test(titre)) return null; const f = nombre(titre, 'fc'), fc = f >= 40 && f <= 230 ? { fc: Math.round(f) } : {};
  const genre = /natation|\bswim|\bnage/i.test(titre) ? 'natation' : /muscu|strength|\bforce\b|\bgym/i.test(titre) ? 'gym' : null; if (!genre) return null;
  const m = titre.match(/(\d[\d\s\u00a0\u202f]*(?:[.,]\d+)?)\s*(km|m)\b/i), n = m && parseFloat(m[1].replace(/[\s\u00a0\u202f]/g, '').replace(',', '.')) * (m[2].toLowerCase() === 'km' ? 1000 : 1);
  return genre === 'gym' ? { genre, minutes: dureeMin, ...fc } : { genre, metres: Math.round(n ?? 0), minutes: dureeMin, ...fc };
}
const genreDe = a => a.seance === 'natation' ? 'natation' : 'gym', cle = a => `${a.jour}|${genreDe(a)}`;
/** Séances à ajouter depuis l'agenda Santé. L'identifiant vient de l'événement : deux appareils créent la même. */
export function depuisSante(evs, actions, aujourdhui) {
  const debut = actions.filter(a => !a.auto).reduce((m, a) => a.jour < m ? a.jour : m, aujourdhui), pris = new Set(actions.filter(a => a.type === 'seance').map(cle)), r = [];
  for (const ev of [...evs].sort((a, b) => (a.jour + a.heure).localeCompare(b.jour + b.heure))) {
    const w = lireEntrainement(ev); if (!w || ev.jour < debut || pris.has(`${ev.jour}|${w.genre}`)) continue;
    const base = { id: `sante-${ev.jour}-${w.genre}`, type: 'seance', jour: ev.jour, source: 'sante', minutes: Math.round(w.minutes), ...(w.fc ? { fc: w.fc } : {}) }; let a = null;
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
