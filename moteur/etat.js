import { ajoute, jourSemaine, lundi } from './dates.js';
import { XP, ORDRE, OBJECTIF_SEMAINE, JOKERS_PAR_MOIS, niveau, stade, partFaite, compteSeance } from './regles.js';

/** Quêtes telles que définies par les actions creer, modifier, supprimer. */
export function quetes(actions) {
  const q = new Map();
  for (const a of actions) {
    const { id, t, jour, type, ref, ...champs } = a;
    if (type === 'creer') q.set(ref, { ref, creee: jour, ...champs });
    else if (type === 'modifier' && q.has(ref)) q.set(ref, { ...q.get(ref), ...champs });
    else if (type === 'supprimer' && q.has(ref)) q.get(ref).supprimee = jour;
  }
  return [...q.values()];
}
/** Une quête est due un jour précis (le) ou certains jours de la semaine (jours, 0 = lundi). */
export const due = (q, jour) => !(q.supprimee && q.supprimee <= jour) &&
  (q.jours ? jour >= q.creee && q.jours.includes(jourSemaine(jour)) : q.le === jour);

/** Jour prévu de chaque séance d'une semaine, déplacements compris. */
export function planning(semaine, actions) {
  const p = Object.fromEntries(ORDRE.map((s, i) => [s, ajoute(semaine, i)]));
  for (const a of actions) if (a.type === 'deplacer' && a.semaine === semaine && p[a.seance]) p[a.seance] = a.vers;
  return p;
}

export function etat(actions, aujourdhui) {
  const domaines = { force: 0, endurance: 0, finances: 0, quotidien: 0 }, jours = {}, semaines = {};
  const leJour = j => jours[j] ??= { xp: 0, seances: {}, quetes: new Set(), budget: false, repas: false, complet: false };
  const gagne = (j, domaine, n) => { domaines[domaine in domaines ? domaine : 'quotidien'] += n; leJour(j).xp += n; };
  const defs = quetes(actions), parRef = new Map(defs.map(q => [q.ref, q])), boss = new Set(), pauses = [], jokersMois = {}, jokersSemaine = {};

  for (const a of actions) {
    const j = leJour(a.jour);
    if (a.type === 'seance') {
      const avant = j.seances[a.seance];
      const garde = !avant || partFaite(a) > partFaite(avant) ? a : avant;
      j.seances[a.seance] = { ...garde, record: !!(a.record || avant?.record) };
    } else if (a.type === 'quete' && !j.quetes.has(a.ref)) {
      j.quetes.add(a.ref);
      const q = { ...a, ...parRef.get(a.ref) };
      gagne(a.jour, q.domaine, q.principale ? XP.principale : XP.secondaire);
    } else if (a.type === 'budget' && !j.budget) { j.budget = true; gagne(a.jour, 'finances', XP.budget); }
    else if (a.type === 'repas' && !j.repas) { j.repas = true; gagne(a.jour, 'quotidien', XP.repas); }
    else if (a.type === 'boss' && !boss.has(a.ref)) { boss.add(a.ref); gagne(a.jour, a.domaine, XP.boss); }
    else if (a.type === 'pause') pauses.push(a);
    else if (a.type === 'joker') {
      const mois = a.jour.slice(0, 7);
      if ((jokersMois[mois] ?? 0) < JOKERS_PAR_MOIS) {
        jokersMois[mois] = (jokersMois[mois] ?? 0) + 1;
        jokersSemaine[a.semaine] = (jokersSemaine[a.semaine] ?? 0) + 1;
      }
    }
  }

  for (const [jour, j] of Object.entries(jours)) {
    const faites = Object.values(j.seances).filter(compteSeance);
    for (const s of faites) {
      gagne(jour, s.seance === 'natation' ? 'endurance' : 'force',
        (partFaite(s) >= 1 ? XP.complete : XP.courte) + (s.record ? XP.record : 0));
    }
    const sem = lundi(jour);
    semaines[sem] = (semaines[sem] ?? 0) + faites.length;
    const seancePrevue = Object.values(planning(sem, actions)).includes(jour);
    const quetesFaites = defs.filter(q => due(q, jour)).every(q => j.quetes.has(q.ref));
    j.complet = (j.budget || j.repas || j.quetes.size > 0) && quetesFaites && (faites.length > 0 || !seancePrevue);
    if (j.complet) gagne(jour, 'quotidien', XP.journee);
  }

  const xp = Object.values(domaines).reduce((a, b) => a + b, 0);
  const enPause = sem => pauses.some(p => p.du <= ajoute(sem, 6) && p.au >= sem);
  const reussie = sem => (semaines[sem] ?? 0) + (jokersSemaine[sem] ?? 0) >= OBJECTIF_SEMAINE;
  const courante = lundi(aujourdhui), debut = Object.keys(semaines).sort()[0];
  let serie = 0;
  if (debut) for (let s = debut; s <= courante; s = ajoute(s, 7)) {
    if (reussie(s)) serie++;
    else if (s < courante && !enPause(s)) serie = 0;
  }
  return {
    xp, domaines, niveau: niveau(xp), stade: stade(xp, xp > 0 && actions.some(a => !a.auto && ['seance', 'quete', 'budget', 'repas', 'boss'].includes(a.type))), jours, semaines, serie, quetes: defs,
    jokers: JOKERS_PAR_MOIS - (jokersMois[aujourdhui.slice(0, 7)] ?? 0),
    enPause: pauses.some(p => p.du <= aujourdhui && p.au >= aujourdhui),
  };
}
