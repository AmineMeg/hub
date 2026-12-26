import { ajoute } from './dates.js';
/** Rendez-vous du hub. « pour » = date du rendez-vous ; « jour » de l'action = date de saisie. */
export function evenements(actions) {
  const m = new Map();
  for (const { type, ref, titre, pour, heure, annuel, rappelMin, dureeMin } of actions) {
    if (type === 'evenement') m.set(ref, { ref, titre, jour: pour, heure: heure ?? null, annuel: !!annuel, rappelMin, dureeMin });
    if (type === 'evenement-modif' && m.has(ref)) Object.assign(m.get(ref), { titre, jour: pour, heure: heure ?? null });
    if (type === 'evenement-suppr') m.delete(ref);
  }
  return [...m.values()];
}
export const signature = e => [e.titre.trim().replace(/\s+/g, ' '), e.jour, e.heure ?? ''].join('|');
const empreinte = t => { let a = 0x811c9dc5, b = 0x1b873593; for (const c of t) { a = Math.imul(a ^ c.charCodeAt(0), 16777619); b = Math.imul(b ^ c.charCodeAt(0), 2654435761); } return 'o' + (a >>> 0).toString(36) + (b >>> 0).toString(36); };
/**
 * Compare le hub et l'agenda Outlook « Hub ». Chaque rendez-vous Outlook garde la signature écrite par le hub :
 * si elle ne correspond plus, c'est qu'il a été modifié dans Outlook, et Outlook l'emporte.
 */
export function comparer({ voulus, outlook, actions, agenda, aujourdhui, maintenant }) {
  const r = { creer: [], modifier: [], supprimer: [], signer: [], actions: [], disparus: 0 }, parRef = new Map(voulus.map(v => [v.ref, v])), vus = new Map();
  const supprimes = new Set(actions.filter(a => a.type === 'evenement-suppr').map(a => a.ref)), lies = new Map(actions.filter(a => a.type === 'lie' && a.agenda === agenda).map(a => [a.ref, Date.parse(a.t)]));
  for (const o of outlook) {
    const s = signature(o); let ref = o.ref;
    if (ref && vus.has(ref)) { if (vus.get(ref) === s) { r.supprimer.push(o.id); continue; } ref = null; } // copie faite dans Outlook = nouveau rendez-vous
    if (!ref) {
      ref = empreinte(o.id); if (!o.importable || supprimes.has(ref)) continue; vus.set(ref, s);
      if (!parRef.has(ref)) r.actions.push({ type: 'evenement', ref, titre: o.titre, pour: o.jour, heure: o.heure, annuel: o.annuel, rappelMin: o.rappelMin, dureeMin: o.dureeMin });
      r.actions.push({ type: 'lie', ref, agenda }); r.signer.push({ id: o.id, ref, sig: s }); continue;
    }
    vus.set(ref, s); const v = parRef.get(ref);
    if (!v) { if (supprimes.has(ref)) r.supprimer.push(o.id); continue; }
    if (s === signature(v)) { if (s !== o.sig) r.signer.push({ id: o.id, ref, sig: s }); continue; }
    if (s === o.sig) { r.modifier.push({ id: o.id, v }); continue; }
    if (!v.seance) r.actions.push({ type: 'evenement-modif', ref, titre: o.titre, pour: o.jour, heure: o.heure });
    else if (!v.figee && o.heure && o.jour >= v.semaine && o.jour <= ajoute(v.semaine, 6) && (o.jour !== v.jour || o.heure !== v.heure)) r.actions.push({ type: 'deplacer', semaine: v.semaine, seance: v.seance, vers: o.jour, heure: o.heure });
    else { r.modifier.push({ id: o.id, v }); continue; }
    r.signer.push({ id: o.id, ref, sig: s });
  }
  const partis = [];
  for (const v of voulus) if (!vus.has(v.ref)) {
    if (!lies.has(v.ref)) { if (v.annuel || v.jour >= aujourdhui) r.creer.push(v); } else if (!v.seance && maintenant - lies.get(v.ref) > 6e5) partis.push(v.ref);
  }
  if (partis.length <= 3) for (const ref of partis) r.actions.push({ type: 'evenement-suppr', ref }); else r.disparus = partis.length; // trop d'un coup : sans doute un incident
  return r;
}
