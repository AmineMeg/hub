import { ajoute, lundi, jourLocal, heureLocale } from './dates.js';
import { lireBudget } from './budget.js';
import { depuisSante, depuisBilans, lireExport, depuisExport } from './sante.js';
import { PROGRAMME } from './seances.js'; import { evenements, signature, comparer } from './agenda.js';
export const PROP = 'String {6b1f0c52-6d0e-4b7e-9a35-52f1c1d0a8e7} Name hub';
const utc = d => ({ dateTime: d.toISOString().slice(0, 19), timeZone: 'UTC' }), lieu = d => new Date(d.dateTime.slice(0, 19) + 'Z');
export function versGraph(v) {
  const c = { subject: v.titre, singleValueExtendedProperties: v.ref ? [{ id: PROP, value: JSON.stringify({ ref: v.ref, sig: signature(v) }) }] : [] };
  if (v.heure) { const d = new Date(`${v.jour}T${v.heure}`); Object.assign(c, { isAllDay: false, start: utc(d), end: utc(new Date(+d + (v.dureeMin ?? 60) * 6e4)), isReminderOn: true, reminderMinutesBeforeStart: v.rappelMin ?? 30 }); }
  else Object.assign(c, { isAllDay: true, showAs: 'free', start: { dateTime: v.jour + 'T00:00:00', timeZone: 'UTC' }, end: { dateTime: ajoute(v.jour, 1) + 'T00:00:00', timeZone: 'UTC' }, isReminderOn: true, reminderMinutesBeforeStart: v.rappelMin ?? 900 });
  if (v.annuel) c.recurrence = { pattern: { type: 'absoluteYearly', interval: 1, month: +v.jour.slice(5, 7), dayOfMonth: +v.jour.slice(8) }, range: { type: 'noEnd', startDate: v.jour } };
  return c;
}
export function depuisGraph(e) {
  const p = e.singleValueExtendedProperties?.find(x => x.id.toLowerCase() === PROP.toLowerCase()); let lien = {}; try { lien = JSON.parse(p.value); } catch { /* pas créé par le hub */ }
  const d = lieu(e.start), duree = (lieu(e.end) - d) / 6e4, motif = e.recurrence?.pattern, annuel = motif?.type === 'absoluteYearly' && (motif.interval ?? 1) === 1;
  return { id: e.id, ref: lien.ref ?? null, sig: lien.sig, titre: e.subject?.trim() || 'Sans titre', jour: e.isAllDay ? e.start.dateTime.slice(0, 10) : jourLocal(d), heure: e.isAllDay ? null : heureLocale(d), annuel, dureeMin: duree, rappelMin: e.isReminderOn ? e.reminderMinutesBeforeStart : undefined, importable: (!e.recurrence || annuel) && duree <= 1440 };
}
async function tout(api, chemin) { const l = []; for (let p = chemin; p;) { const r = await api('GET', p); l.push(...r.value); p = r['@odata.nextLink']; } return l; }

/** Journaux : chaque appareil n'écrit que son propre fichier dans OneDrive\Hub. */
async function journaux({ api, telecharge, stock, aujourdhui }) {
  const depose = (nom, t) => api('PUT', `/me/drive/root:/Hub/${nom}.jsonl:/content`, t), texte = stock.texte();
  if (texte && stock.lit('envoye', 0) !== texte.length) { await depose(`donnees/${stock.appareil}`, texte); stock.note('envoye', texte.length); }
  if (texte && stock.lit('sauvegarde', '') !== lundi(aujourdhui)) { await depose(`sauvegardes/${stock.appareil}-${lundi(aujourdhui)}`, texte); stock.note('sauvegarde', lundi(aujourdhui)); }
  const avant = stock.lit('autres', {}), apres = { ...avant }; let change = false;
  for (const f of await tout(api, '/me/drive/root:/Hub/donnees:/children?$top=200')) {
    const nom = f.name.replace(/\.jsonl$/, ''); if (nom === f.name || nom === stock.appareil || avant[nom]?.eTag === f.eTag) continue;
    apres[nom] = { eTag: f.eTag, texte: await telecharge(f) }; change = true;
  }
  if (change) stock.note('autres', apres);
}
/** Agenda du travail : nommé « Travail », ou abonné sans être renommé (il porte alors une adresse mail). */
export const estTravail = nom => /travail|@/i.test(nom);
async function agendas({ api, stock, actions, aujourdhui, maintenant, seances }) {
  const liste = await tout(api, '/me/calendars?$select=id,name&$top=100'); let hub = liste.find(c => c.id === stock.lit('agendaHub', null)) ?? liste.find(c => c.name === 'Hub');
  if (!hub) hub = await api('POST', '/me/calendars', { name: 'Hub' });
  if (stock.lit('agendaHub', null) !== hub.id) stock.note('agendaHub', hub.id);
  const base = `/me/calendars/${hub.id}/events`; // seule adresse d'écriture dans Outlook
  const outlook = (await tout(api, `${base}?$top=200&$select=id,subject,start,end,isAllDay,recurrence,isReminderOn,reminderMinutesBeforeStart&$expand=singleValueExtendedProperties($filter=id eq '${PROP}')`)).map(depuisGraph);
  const voulus = [...evenements(actions()), ...[lundi(aujourdhui), ajoute(lundi(aujourdhui), 7)].flatMap(semaine => seances(semaine).filter(s => s.etat !== 'ratee').map(s => ({ ref: `s:${semaine}:${s.seance}`, semaine, seance: s.seance, figee: s.etat === 'faite', titre: PROGRAMME[s.seance].nom, jour: s.jour, heure: s.heure, rappelMin: 45, dureeMin: s.heure < '11:00' ? 90 : 60 })))];
  const r = comparer({ voulus, outlook, actions: actions(), agenda: hub.id, aujourdhui, maintenant });
  for (const v of r.creer) { await api('POST', base, { ...versGraph(v), transactionId: `hub-${v.ref}` }); stock.ajouter({ type: 'lie', ref: v.ref, agenda: hub.id, auto: true }); }
  for (const { id, v } of r.modifier) await api('PATCH', `${base}/${id}`, versGraph(v));
  for (const id of r.supprimer) await api('DELETE', `${base}/${id}`);
  for (const a of r.actions) stock.ajouter({ ...a, auto: true });
  for (const { id, ref, sig } of r.signer) await api('PATCH', `${base}/${id}`, { singleValueExtendedProperties: [{ id: PROP, value: JSON.stringify({ ref, sig }) }] });
  const de = ajoute(lundi(aujourdhui), -7), a = ajoute(aujourdhui, 60), lus = [], montre = [];
  for (const c of liste) if (c.id !== hub.id) for (const e of await tout(api, `/me/calendars/${c.id}/calendarView?startDateTime=${de}T00:00:00Z&endDateTime=${a}T00:00:00Z&$top=200&$select=id,subject,start,end,isAllDay,isCancelled`)) if (!e.isCancelled) { const x = depuisGraph(e); if (c.name === 'Santé') montre.push(x); else lus.push({ titre: x.titre, jour: x.jour, heure: x.heure, ...(estTravail(c.name) && { travail: true }) }); }
  for (const s of [...depuisSante(montre, actions(), aujourdhui), ...depuisBilans(montre, actions())]) stock.ajouter(s);
  if (JSON.stringify(lus) !== JSON.stringify(stock.lit('agendas', []))) stock.note('agendas', lus);
  return r;
}
/** Export de la montre : le plus récent entre le relais (Hub/relais.json) et le dossier OneDrive Hub/sante. Lecture seule. */
async function montre({ api, telecharge, stock, actions, aujourdhui, maintenant, relais }) {
  let vus = stock.lit('montreVus', {}); if (vus.v !== 3) vus = { v: 3 }; // relit tout quand le hub apprend de nouvelles mesures
  const lus = [], garde = x => { if (x) lus.push(x); };
  const f = (await tout(api, '/me/drive/root:/Hub/sante:/children?$top=200').catch(() => [])).filter(x => /\.json$/i.test(x.name)).sort((a, b) => b.lastModifiedDateTime.localeCompare(a.lastModifiedDateTime))[0];
  if (f && vus.fichier !== f.eTag) { garde(lireExport(JSON.parse(await telecharge(f)))); vus.fichier = f.eTag; }
  if (relais && +maintenant - (vus.quand ?? 0) > 9e5) { // au plus tous les quarts d'heure
    try { const r = JSON.parse(await telecharge(await api('GET', '/me/drive/root:/Hub/relais.json')));
      if (r.url) { for (const cle of (await relais(r, '')).cles.sort().reverse().slice(0, 5)) { if (cle === vus.cle) break; const x = lireExport(await relais(r, '?cle=' + encodeURIComponent(cle))); if (x) { garde(x); vus.cle = cle; break; } } }
    } finally { vus.quand = +maintenant; stock.note('montreVus', { ...vus }); }
  }
  const x = lus.sort((a, b) => b.date.localeCompare(a.date))[0], avant = stock.lit('montre', null);
  if (x && !(avant?.date > x.date)) { for (const a of depuisExport(x, actions(), aujourdhui)) stock.ajouter(a); stock.note('montre', { date: x.date, jours: x.jours, seances: x.seances }); }
  stock.note('montreVus', { ...vus });
}
/** Résumé du widget iPhone, déposé sur le relais quand il change, et au moins toutes les heures pour prouver qu'il est à jour. */
async function widget({ api, telecharge, stock, maintenant, relais, resume }) {
  const r = relais && resume?.(); if (!r) return; const texte = JSON.stringify(r), e = stock.lit('widget', {}); if (e.texte === texte && +maintenant - e.quand < 36e5) return;
  const acces = JSON.parse(await telecharge(await api('GET', '/me/drive/root:/Hub/relais.json'))); if (!acces.url) return;
  await relais(acces, '?resume', { ...r, maj: +maintenant }); stock.note('widget', { texte, quand: +maintenant });
}
export async function synchroniser(c) { await journaux(c); const r = await agendas(c); await lireBudget(c).catch(() => {}); await montre(c).catch(() => {}); await widget(c).catch(() => {}); // facultatif : une panne ici ne bloque pas le reste
  if (c.stock.texte().length !== c.stock.lit('envoye', 0)) await journaux(c); return r; }
