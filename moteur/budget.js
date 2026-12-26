import { regles } from './budget-regles.js'; import { ajoute, jourLocal } from './dates.js';
const arrondi = n => Math.round(n * 100) / 100, joli = s => s.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
const moisApres = m => { const [a, n] = m.split('-').map(Number); return n === 12 ? `${a + 1}-01` : `${a}-${String(n + 1).padStart(2, '0')}`; };
/** Résumé de « Mon budget » gardé par le hub : dépenses courantes récentes et budgets prévus, rien d'autre. */
export function resumeBudget(data, aujourdhui) {
  data = { ...data, keys: data.keys ?? {}, settings: data.settings ?? {} }; const r = regles(data), mois = aujourdhui.slice(0, 7), suivant = moisApres(mois), depuis = ajoute(aujourdhui, -45);
  const ops = data.transactions.filter(t => t.date >= depuis && r.isDailyTx(t)).map(t => ({ jour: t.date, nom: joli(r.keyOf(t.label)), montant: arrondi(-t.amount), cat: r.catOf(t) })).sort((a, b) => b.jour.localeCompare(a.jour));
  const plans = {}; for (const m of [mois, suivant]) { const b = data.budgets?.[m]; if (b) { const { total, ...env } = r.envPlan(m); plans[m] = { total, env, revenus: arrondi(b.income + (b.other || 0)), fixes: b.fixedTotal, epargne: b.saving, reste: b.rest }; } }
  const banques = Object.entries(data.settings.bankSync ?? {}).map(([id, b]) => ({ nom: r.BANK_NAMES[id] ?? id, ok: !!b.ok, jusquau: b.until, derniere: data.transactions.filter(t => id === 'lbp' ? t.account === 'CCP Banque Postale' : t.account.startsWith('N26 · ')).reduce((m, t) => t.date > m ? t.date : m, '') }));
  return { maj: data.updatedAt, mois, suivant, ops, plans, banques, enveloppes: r.ENV_DEFS.map(e => ({ id: e.id, icone: e.icon, nom: e.label })) };
}
/** Chiffres du jour : hier, le mois, et ce qu'il reste par jour si un budget est prévu ce mois-ci. */
export function pointBudget(b, aujourdhui) {
  const mois = aujourdhui.slice(0, 7), hier = ajoute(aujourdhui, -1), somme = l => arrondi(l.reduce((n, o) => n + o.montant, 0)), du = b.ops.filter(o => o.jour.startsWith(mois)), plan = b.plans[mois] ?? null;
  const cats = {}; for (const o of du) cats[o.cat] = arrondi((cats[o.cat] ?? 0) + o.montant);
  const [a, m] = mois.split('-').map(Number), jours = new Date(a, m, 0).getDate() - +aujourdhui.slice(8) + 1, depense = somme(du), reste = plan ? arrondi(plan.total - depense) : null;
  return { hier: b.ops.filter(o => o.jour === hier), totalHier: somme(b.ops.filter(o => o.jour === hier)), depense, cats, plan, reste, parJour: plan ? Math.max(0, Math.floor(reste / jours)) : null, jours };
}
export async function lireBudget({ api, telecharge, stock, aujourdhui }) {
  const f = await api('GET', '/me/drive/root:/Budget/budget-donnees.json'), cle = `${f.eTag}|${aujourdhui}`; if (stock.lit('budget', null)?.cle === cle) return;
  const b = { cle, ...resumeBudget(JSON.parse(await telecharge(f)), aujourdhui) }; stock.note('budget', b);
}
const total = (b, jour) => arrondi(b.ops.filter(o => o.jour === jour).reduce((n, o) => n + o.montant, 0));
/** Objectif d'une journée : le budget du mois, sinon une journée habituelle (médiane des 30 jours d'avant). */
export function objectifJour(b, jour) {
  const plan = b.plans[jour.slice(0, 7)]; if (plan) { const [a, m] = jour.split('-').map(Number); return { prevu: true, montant: arrondi(plan.total / new Date(a, m, 0).getDate()) }; }
  const l = Array.from({ length: 30 }, (_, i) => total(b, ajoute(jour, -1 - i))).sort((x, y) => x - y); return { prevu: false, montant: arrondi((l[14] + l[15]) / 2) };
}
/** Avis du matin sur les dépenses de la veille. « eur » met en forme les montants (ou les cache). */
export function brief(b, aujourdhui, heure, eur) {
  const maj = jourLocal(new Date(b.maj)), frais = maj >= aujourdhui, p = pointBudget(b, aujourdhui), o = objectifJour(b, ajoute(aujourdhui, -1)), t = p.totalHier, l = [];
  if (!frais && heure < '09:00') return { titre: 'Ton brief arrive', ton: 'attente', lignes: ['Tes banques se mettent à jour à 8 h, quand ton PC est allumé.'] };
  const ref = o.prevu ? `${eur(o.montant)} prévus par jour` : `${eur(o.montant)} pour une journée habituelle`, bon = t <= o.montant;
  let titre = !t ? 'Rien dépensé hier' : bon ? 'Hier, tu as bien tenu' : t <= Math.max(50, o.montant * 2) ? 'Hier, un peu au-dessus' : 'Hier, grosse journée';
  if (!frais && !t) titre = 'Rien reçu pour hier'; else if (t) l.push(`${eur(t)} dépensés, contre ${ref}.`);
  const gros = [...p.hier].sort((x, y) => y.montant - x.montant)[0]; if (p.hier.length > 1 && gros.montant >= t * 0.4) l.push(`Le plus gros : ${gros.nom}, ${eur(gros.montant)}.`);
  if (p.plan) {
    for (const c of new Set(p.hier.map(x => x.cat))) { const e = b.enveloppes.find(x => x.id === c), max = p.plan.env[c]; if (!e || !max) continue; const v = p.cats[c] ?? 0;
      if (v > max) l.push(`${e.nom} : enveloppe du mois dépassée de ${eur(v - max)}.`); else if (v >= max * 0.8) l.push(`${e.nom} : plus que ${eur(max - v)} pour ce mois.`); }
    l.push(p.reste < 0 ? `Le budget du mois est dépassé de ${eur(-p.reste)} : garde seulement l’indispensable.` : `Pour finir le mois dans le budget : ${eur(p.parJour)} par jour au maximum.`);
  } else if (!bon) l.push('Une journée plus calme aujourd’hui rééquilibre.');
  if (!frais) l.push('Rien de nouveau reçu ce matin : ton PC était peut-être éteint.');
  const ko = b.banques.filter(x => !x.ok).map(x => x.nom); if (ko.length) l.push(`${ko.join(' et ')} n’a pas répondu au dernier essai : il peut manquer des dépenses.`);
  return { titre, ton: !t && !frais ? 'attente' : bon ? 'bon' : 'haut', lignes: l };
}
const HORS = ['dettes', 'frais', 'imprevus'], VITAL = ['courses', 'maison']; // se nourrir et se soigner : jamais « à éviter »
/** Brief de la page Jour : hier, son effet sur le mois, et ce qui est possible aujourd'hui. Sans budget prévu, aucune limite n'est inventée. */
export function matin(b, aujourdhui, heure) {
  const frais = jourLocal(new Date(b.maj)) >= aujourdhui, mois = aujourdhui.slice(0, 7), jHier = ajoute(aujourdhui, -1), mHier = jHier.slice(0, 7), somme = f => arrondi(b.ops.filter(f).reduce((n, o) => n + o.montant, 0));
  const nbJours = m => { const [a, n] = m.split('-').map(Number); return new Date(a, n, 0).getDate(); }, liste = b.ops.filter(o => o.jour === jHier).sort((x, y) => y.montant - x.montant), t = arrondi(liste.reduce((n, o) => n + o.montant, 0));
  const r = { attente: !frais && heure < '09:00', frais, hier: { total: t, liste, habituel: objectifJour({ ...b, plans: {} }, jHier).montant }, manque: b.banques.filter(x => !x.ok).map(x => x.nom) };
  // effet d'hier, sur le mois d'hier (le 1er, c'est encore le mois d'avant)
  const apres = somme(o => o.jour.startsWith(mHier) && o.jour <= jHier), ph = b.plans[mHier]; r.effet = { mois: mHier, avant: arrondi(apres - t), apres, total: ph?.total ?? null };
  const p = b.plans[mois]; r.jour = null; const sv = Object.keys(b.plans).filter(m => m > mois).sort()[0]; r.ensuite = sv ? { mois: sv, parJour: Math.floor(b.plans[sv].total / nbJours(sv)) } : null; if (!p) return r;
  const jours = nbJours(mois) - +aujourdhui.slice(8) + 1, parJour = (avant, n) => Math.max(0, Math.floor((p.total - avant) / n)), veille = somme(o => o.jour.startsWith(mois) && o.jour < aujourdhui), deja = somme(o => o.jour === aujourdhui), reste = arrondi(p.total - veille - deja), max = parJour(veille, jours);
  if (mHier === mois) { r.effet.parJourAvant = parJour(veille - t, jours + 1); r.effet.parJour = max; }
  const oui = [], non = [], vital = []; for (const e of b.enveloppes.filter(e => !HORS.includes(e.id))) { const prevu = p.env[e.id] ?? 0, v = somme(o => o.jour.startsWith(mois) && o.jour <= aujourdhui && o.cat === e.id), l = { nom: e.nom, icone: e.icone };
    if (VITAL.includes(e.id) && v >= prevu) { if (prevu) vital.push(l); } else if (!prevu) non.push({ ...l, raison: 'rien de prévu' }); else if (v >= prevu) non.push({ ...l, raison: 'enveloppe finie' }); else if (reste > 0) oui.push({ ...l, reste: Math.min(arrondi(prevu - v), reste) }); }
  r.jour = { max, deja, reste: Math.max(0, arrondi(max - deja)), mois: reste, jours, total: p.total, oui: oui.sort((x, y) => y.reste - x.reste), non, vital, trou: p.reste < 0 ? -p.reste : 0 }; return r;
}
