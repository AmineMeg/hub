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
export async function lireBudget({ api, telecharge, stock, aujourdhui, actions }) {
  const f = await api('GET', '/me/drive/root:/Budget/budget-donnees.json'), cle = `${f.eTag}|${aujourdhui}`; if (stock.lit('budget', null)?.cle === cle) return;
  const b = { cle, ...resumeBudget(JSON.parse(await telecharge(f)), aujourdhui) }; stock.note('budget', b);
  for (const a of actions ? joursTenus(b, actions(), aujourdhui) : []) stock.ajouter(a);
}
const total = (b, jour) => arrondi(b.ops.filter(o => o.jour === jour).reduce((n, o) => n + o.montant, 0));
/** Objectif d'une journée : le budget du mois, sinon une journée habituelle (médiane des 30 jours d'avant). */
export function objectifJour(b, jour) {
  const plan = b.plans[jour.slice(0, 7)]; if (plan) { const [a, m] = jour.split('-').map(Number); return { prevu: true, montant: arrondi(plan.total / new Date(a, m, 0).getDate()) }; }
  const l = Array.from({ length: 30 }, (_, i) => total(b, ajoute(jour, -1 - i))).sort((x, y) => x - y); return { prevu: false, montant: arrondi((l[14] + l[15]) / 2) };
}
/** XP finances automatique : une fois par jour, si la veille est connue et sous l'objectif. Même identifiant sur tous les appareils. */
export function joursTenus(b, actions, aujourdhui) {
  const debut = actions.filter(a => !a.auto).reduce((m, a) => a.jour < m ? a.jour : m, aujourdhui), maj = jourLocal(new Date(b.maj)), r = [];
  for (let i = 6; i >= 0; i--) { const j = ajoute(aujourdhui, -i), hier = ajoute(j, -1);
    if (j > debut && j <= maj && !actions.some(a => a.type === 'budget' && a.jour === j) && total(b, hier) <= objectifJour(b, hier).montant) r.push({ id: `budget-${j}`, type: 'budget', jour: j, auto: true }); }
  return r;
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
