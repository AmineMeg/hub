// Stockage local. Une clé par usage ; les autres fenêtres sont prévenues par l'événement « storage ».
import { lire, ecrire, fusionner } from '../moteur/journal.js';
import { sansDoublonSante } from '../moteur/sante.js';
import { jourLocal } from '../moteur/dates.js';
const demo = new URLSearchParams(location.search).has('demo') ? 'demo.' : '', K = n => `hub.${demo}${n}`;
const lit = (n, d) => { try { return JSON.parse(localStorage.getItem(K(n))) ?? d; } catch { return d; } };
export const appareil = lit('appareil', null) ?? (() => { const id = crypto.randomUUID?.().slice(0, 8) ?? Math.random().toString(36).slice(2, 10); localStorage.setItem(K('appareil'), JSON.stringify(id)); return id; })();
let n = 0, auditeur = () => {}; export const surAjout = f => { auditeur = f; };
const nouvelId = () => `${appareil}-${Date.now().toString(36)}-${(n++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;
export function charger() { const l = [localStorage.getItem(K('journal')) ?? '', ...Object.values(lit('autres', {})).map(a => a.texte)].map(lire); return { actions: sansDoublonSante(fusionner(l.map(x => x.actions))), erreurs: l.reduce((n, x) => n + x.erreurs, 0) }; }
/** Ajoute à la fin du journal sans jamais réécrire l'existant. */
export function ajouter(action, quand) {
  const a = { id: nouvelId(), t: quand.toISOString(), ...action }, avant = localStorage.getItem(K('journal')) ?? '';
  setTimeout(auditeur); localStorage.setItem(K('journal'), avant + (avant && !avant.endsWith('\n') ? '\n' : '') + ecrire([a])); return a;
}
export const texteJournal = () => localStorage.getItem(K('journal')) ?? '';
export const note = (cle, valeur) => valeur === null ? localStorage.removeItem(K(cle)) : localStorage.setItem(K(cle), JSON.stringify(valeur));
export const relit = lit;
export const pourSynchro = { appareil, texte: texteJournal, lit, note, ajouter: a => ajouter({ jour: a.jour ?? jourLocal(new Date()), ...a }, new Date()) };
export const estDemo = !!demo;
