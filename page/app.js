import { ALIMENTS, MOMENTS, bascule, habituels, momentDe, repasDu } from '../moteur/repas.js';
import { ajoute, lundi, jourLocal, heureLocale, jourSemaine, ecart } from '../moteur/dates.js';
import { etat, due } from '../moteur/etat.js'; import { niveau } from '../moteur/regles.js';
import { PROGRAMME, prevues, prochaineCharge } from '../moteur/seances.js'; import { rangAcquis, force1 } from '../moteur/rangs.js';
import { humeur } from '../moteur/humeur.js'; import { comprendre } from '../moteur/phrase.js';
import { resumeWidget } from '../moteur/widget.js'; import { evenements as evs } from '../moteur/agenda.js'; import * as N from './nuage.js';
import { recuperation, mesures, montreDu, detail, MUSCLES, bouteille, BOUTEILLE, doubleFinie } from '../moteur/corps.js'; import { pointBudget, brief, matin } from '../moteur/budget.js'; import { forme, norme, place } from '../moteur/forme.js'; import * as S from './stock.js';
const P = new URLSearchParams(location.search), $ = s => document.querySelector(s);
const decal = P.get('maintenant') ? new Date(P.get('maintenant')) - Date.now() : 0, mtn = () => new Date(Date.now() + decal);
const h = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), JRS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const jolie = j => new Date(j + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), nb = x => String(x).replace('.', ',');
const VUES = [['jour', 'Jour'], ['suivi', 'Suivi'], ['seance', 'Séance'], ['agenda', 'Agenda'], ['budget', 'Budget'], ['progres', 'Progrès'], ['reglages', 'Paramètres']];
const ICONES = { jour: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>', suivi: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.500 6-11 6-11z"/>', seance: '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>', agenda: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>', budget: '<path d="M18 7.500A7 7 0 1 0 18 16.500M4 10.500h9M4 13.500h9"/>', progres: '<path d="M4 19V13M10 19V9M16 19V5M4 21h16"/>', reglages: '<path d="M3 7h9M18 7h3M3 17h3M12 17h9"/><circle cx="15" cy="7" r="2.800"/><circle cx="9" cy="17" r="2.800"/>' };
let vue = S.relit('vue', 'jour'), sem = 0, choisi = null, fete = 0, eclot = 0, touche = Date.now(), A, E, J;
const surDuo = !!window.Pont || P.has('duo');
/** Sur le Duo, un bouton cache les montants quand il y a du monde ; le choix est gardé. */
const cache = () => surDuo && S.relit('montantsCaches', false), eur = (n, d = 0) => cache() ? '•••' : n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: d, maximumFractionDigits: d });
/** Duo étalé : une seule fenêtre sur les deux écrans. Rien ne doit passer sous la charnière. */
const mode = () => innerWidth < 1000 ? 'tel' : surDuo ? 'duo' : 'pc';
const etale = () => mode() === 'duo' && vue !== 'jour';
const moities = (g, d) => mode() !== 'tel' ? `<div class="moitie">${g}</div><div class="moitie">${d}${pied()}</div>` : g + d + pied();
/** Titre d'une page : ce qu'il faut retenir, puis la suite en plus clair. */
const tete = (nom, fort, doux, boutons = '') => `<header class="entete"><div class="pousse"><p class="date">${nom}</p><h1>${fort} <span>${doux}</span></h1></div>${boutons ? `<div class="outils">${boutons}</div>` : ''}</header>`;
/** Une page : son titre et ses blocs { zone: html }. PC : grille du même nom. Duo : `gauche` à gauche, le reste à droite. Téléphone : à la suite. */
function page(nom, titre, blocs, gauche) {
  const l = Object.entries(blocs).filter(([, x]) => x), m = mode(), suite = (f) => l.filter(([k]) => f(k)).map(([, x]) => x).join('');
  if (m === 'pc') return `${titre}<div class="grille g-${nom}">${l.map(([k, x]) => `<div class="bloc" style="grid-area:${k}">${x}</div>`).join('')}</div>${pied()}`;
  return m === 'duo' ? moities(titre + suite(k => gauche.includes(k)), suite(k => !gauche.includes(k))) : titre + suite(() => true) + pied();
}
const s_ = n => n > 1 ? 's' : '', court = j => `${+j.slice(8)}/${j.slice(5, 7)}`;
const PHRASES = { oeuf: ['Valide une quête pour me faire éclore.'], fatigue: ['Cinq minutes. Bon, trois.', 'J’ouvre un œil. L’autre suivra.'], pret: ['Bandeau mis. Et toi ?', 'On y va avant que je change d’avis.'], enerve: ['La séance, c’était hier. Je dis ça, je dis rien.', 'Une petite quête et j’oublie tout.'], fete: ['Pas mal du tout.', 'Je suis presque impressionné.'], tranquille: ['Je surveille. Continue.', 'Tout va bien. Pour l’instant.'], dort: ['Zzz.'], inquiet: ['Te revoilà ? Une seule quête suffit.'], curieux: ['Il se prépare quelque chose…'] };

function lireTout() { J = jourLocal(mtn()); const c = S.charger(); A = c.actions; E = etat(A, J); E.erreurs = c.erreurs; rappels(); }
const evenements = () => evs(A);
const evLe = j => evenements().filter(e => e.jour === j || (e.annuel && e.jour.slice(5) === j.slice(5) && j >= e.jour)).sort((a, b) => (a.heure ?? '').localeCompare(b.heure ?? ''));
const debut = () => A.filter(a => !a.auto).reduce((m, a) => a.jour < m ? a.jour : m, J);
const autres = j => S.relit('agendas', []).filter(e => e.jour === j).sort((a, b) => (a.heure ?? '').localeCompare(b.heure ?? ''));
const seances = s => prevues(s, A, J, debut()), seanceDu = j => seances(lundi(j)).find(x => x.jour === j);
function quetesDuJour() {
  const reste = E.quetes.filter(q => q.le && q.le === ajoute(J, -1) && due(q, q.le) && !Object.entries(E.jours).some(([j, x]) => j >= q.le && x.quetes.has(q.ref)));
  const fait = r => E.jours[J]?.quetes.has(r); const faitesReport = E.quetes.filter(q => q.le === ajoute(J, -1) && fait(q.ref));
  return [...E.quetes.filter(q => due(q, J)), ...reste.map(q => ({ ...q, report: true })), ...faitesReport].map(q => ({ ...q, fait: fait(q.ref) }));
}
function feter(avant) { if (E.xp <= avant.xp) return; fete = Date.now() + 3500; if (avant.stade === 'oeuf') eclot = Date.now() + 5400; if (E.niveau.n > avant.niveau.n || E.stade !== avant.stade) pluie(); setTimeout(rendre, 3600); if (eclot) setTimeout(rendre, 5500); }
function agir(action, message, joie = true) {
  const avant = E, a = S.ajouter({ jour: J, ...action }, mtn()); lireTout();
  if (joie) feter(avant);
  const gain = E.xp - avant.xp; toast(`${message}${gain > 0 ? ` +${gain} XP` : ''}`, a.id); rendre(); return a;
}
let tt; function toast(texte, id) { const t = $('#toast'); t.innerHTML = `<span>${h(texte)}</span>${id ? `<button class="petit" data-a="annuler" data-id="${h(id)}">Annuler</button>` : ''}`; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 6000); }
function pluie() { const d = document.createElement('div'); d.id = 'pluie'; d.innerHTML = Array.from({ length: 26 }, () => `<i style="left:${Math.random() * 96}%;animation-delay:${Math.random()}s"></i>`).join(''); document.body.append(d); setTimeout(() => d.remove(), 3500); }
function humeurActuelle(qs, s) {
  const jrs = A.filter(a => !a.auto).map(a => a.jour).filter(j => j <= J).sort(), proche = evenements().map(e => { const j = e.annuel ? [J.slice(0, 4), +J.slice(0, 4) + 1].map(y => y + e.jour.slice(4)).find(x => x >= J) : e.jour; return ecart(J, j); }).filter(n => n >= 0);
  const actif = j => { const x = E.jours[j]; return !!x && (x.xp > 0); };
  return humeur({ heure: heureLocale(mtn()), fete: fete > Date.now(), seance: s ? { heure: s.heure, faite: s.etat === 'faite' } : null, sansAction: jrs.length ? ecart(jrs.at(-1), J) : 0,
    retard: jrs.length > 0 && jrs[0] < J && (seances(lundi(J)).some(x => x.etat !== 'faite' && x.etat !== 'prevue') || qs.some(q => q.report && !q.fait)), repos: !s, enPause: E.enPause, agiAujourdhui: actif(J), evenementDans: proche.length ? Math.min(...proche) : null });
}
function vueJour() {
  const s = seanceDu(J), qs = quetesDuJour();
  const cases = [...(s ? [s.etat === 'faite'] : []), ...qs.map(q => q.fait)];
  const ligne = (fait, a, titre, droite, id = '') => `<button class="quete ${fait ? 'fait' : ''}" data-a="${a}" data-id="${h(id)}" aria-pressed="${fait}"><span class="rond"></span><span class="pousse">${h(titre)}</span><span class="gris">${h(droite)}</span></button>`;
  const proch = !s && [0, 7].flatMap(n => seances(ajoute(lundi(J), n))).filter(x => x.jour > J && x.etat !== 'faite' && x.etat !== 'ratee').sort((a, b) => a.jour.localeCompare(b.jour))[0];
  const f = forme(duJour, J), nom = x => h(PROGRAMME[x.seance].nom), quand = proch && (proch.jour === ajoute(J, 1) ? 'demain' : new Date(proch.jour + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long' }));
  const suite = s ? (s.etat === 'faite' ? 'Séance faite, bien joué.' : `${nom(s)} à ${h(s.heure)}.`) : proch ? `Repos, prochaine séance ${quand} à ${h(proch.heure)}.` : 'Repos aujourd’hui.', maj = S.relit('derniere', null), vieux = maj && Date.now() - maj > 1296e5;
  const info = (t, d, v, fond = '') => `<${v ? `button data-a="vue" data-id="${v}"` : 'div'} class="ligne" ${fond && `style="--pt:${fond}"`}><i class="puce"></i><span class="pousse">${t}</span><span class="gris">${d}</span></${v ? 'button' : 'div'}>`, b = bouteille(A), eau = mesures(A, J).eau;
  const blocs = { forme: carteForme(), afaire: `<div class="carte afaire"><div class="rang titre"><h2 class="pousse">À faire</h2>${cases.length ? `<small>${cases.filter(Boolean).length} sur ${cases.length}</small>` : ''}</div>
  ${s && s.etat !== 'faite' ? `<button class="p" data-a="ouvrir-seance" data-id="${s.seance}">${S.relit('encours', null) ? 'Reprendre' : s.etat === 'rattrapage' ? 'Rattraper' : 'Commencer'} : ${nom(s)}</button>` : ''}
  ${qs.map(q => ligne(q.fait, 'quete', q.titre, q.report ? 'Hier' : q.heure ?? (q.principale ? 'Principale' : ''), q.ref)).join('')}
  ${[...evLe(J), ...autres(J)].map(e => info(h(e.titre), h(e.heure ?? 'Journée'), 'agenda', e.travail ? '#0fa3a3' : '#1e90f0')).join('')}
  ${info('Eau', eau === null ? 'À noter' : `${litres(eau)} bus`, 'suivi', '#8ad4ff')}
  <form data-f="quete" class="rang"><input name="t" maxlength="80" placeholder="Ajouter une quête" aria-label="Ajouter une quête" required><button class="petit p" aria-label="Ajouter">+</button></form></div>` };
  return `<header class="entete"><div class="pousse"><p class="date">${h(jolie(J))}, ${heureLocale(mtn())}</p><h1>${f ? { haut: 'Bien reposé.', normal: 'Journée normale.', bas: 'Vas-y doucement.' }[f.ton] : 'Bonne journée.'} <span>${suite}</span></h1></div></header>${vieux ? pied() : ''}
  <div class="grille ${dernierJour(j => Object.keys(duJour(j)).length > 1) ? '' : 'sans'}">${mode() === 'duo' && carteMatin() ? carteMatin() + blocs.afaire : `${blocs.forme}${carteMatin()}${blocs.afaire}`}${mode() === 'duo' ? '' : vueDroite()}</div>`;
}
/** Dernière synchro, sur chaque page. Au-delà de 36 h, c'est écrit en clair. */
function pied() { if (S.estDemo) return '<p class="maj">Données d’exemple</p>'; const d = S.relit('derniere', null); if (!d) return '<p class="maj">Pas encore synchronisé</p>'; const vieux = Date.now() - d > 1296e5;
  return `<p class="maj ${vieux ? 'vieux' : ''}">${vieux ? 'Attention, pas de synchro depuis plus de 36 h. Dernière : ' : 'Mis à jour '}${new Date(d).toLocaleString('fr-FR', { ...(vieux || jourLocal(new Date(d)) !== jourLocal(new Date()) ? { weekday: 'long' } : {}), hour: '2-digit', minute: '2-digit' })}</p>`; }
const litres = cl => cl < 100 ? `${Math.round(cl)} cl` : `${nb(Math.round(cl) / 100)} l`;
/** Bouteille de 1,5 l : le niveau se glisse au doigt. Le fond est à y = 192, le plein à y = 42. */
const yEau = cl => 192 - cl, reste = cl => cl ? `Reste ${litres(cl)}` : 'Vide';
const FORME = 'M27 14h16v12q0 6 9 13 8 6 8 16v128q0 11-11 11H21q-11 0-11-11V55q0-10 8-16 9-7 9-13z';
/** Niveau glissé, encore modifiable : compté à l'écran tout de suite, verrouillé après 30 s, au clic, ou en quittant le hub. */
const DELAI = 3e4; let essai = null, essaiDepuis = 0, minuteur;
const verrouille = () => { clearTimeout(minuteur); if (essai !== null && essai < bouteille(A).reste) boire({ reste: essai }); else essai = null; };
const regle = cl => { clearTimeout(minuteur); essai = cl < bouteille(A).reste ? cl : null; essaiDepuis = Date.now(); if (essai !== null) minuteur = setTimeout(verrouille, DELAI); rendre(true); };
function carteEau(cl) {
  const b = bouteille(A), f = b.finies[J] ?? 0; if (essai >= b.reste) essai = null; const niv = essai ?? b.reste, y = yEau(niv); if (essai !== null) cl = (cl ?? 0) + b.reste - niv;
  return `<div class="eau"><svg id="bout" viewBox="0 0 92 200" tabindex="0" role="slider" aria-label="Eau restante dans la bouteille" aria-valuemin="0" aria-valuemax="${b.reste}" aria-valuenow="${niv}" aria-valuetext="${reste(niv)}"><clipPath id="vr"><path d="${FORME}"/></clipPath><path d="${FORME}" fill="#fff" fill-opacity=".32"/><g clip-path="url(#vr)">${essai === null ? '' : `<rect y="${yEau(b.reste)}" width="70" height="${b.reste - niv}" fill="#8ad4ff" fill-opacity=".4"/>`}<g id="niv" transform="translate(0 ${y})"><rect width="70" height="200" fill="#1e90f0" fill-opacity=".82"/><rect x="16" width="7" height="200" fill="#fff" fill-opacity=".28"/><rect width="70" height="6" fill="#8ad4ff"/></g></g><path d="${FORME}" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="2.5" stroke-linejoin="round"/><rect x="25" y="3" width="20" height="12" rx="3" fill="#6d4aff" stroke="none"/>${[100, 50].map(c => `<path d="M46 ${yEau(c)}h12" stroke="currentColor" stroke-opacity=".6" stroke-width="2.5"/><text x="66" y="${yEau(c) + 4}">${c === 100 ? '1 l' : '50'}</text>`).join('')}<g id="poi" transform="translate(0 ${y})"><path d="M4 0h62" stroke="currentColor" stroke-width="2"/><circle cx="35" r="9" fill="#fff" stroke="#6d4aff" stroke-width="2.5"/><path d="M32-2l3-3 3 3M32 2l3 3 3-3" fill="none" stroke="#17131f" stroke-width="1.8"/></g></svg>
  <div class="pousse"><p class="grand">${cl === null ? 'Pas noté' : `${litres(cl)}`}</p><small>${f ? `${f} bouteille${f > 1 ? 's' : ''} finie${f > 1 ? 's' : ''} aujourd’hui` : cl === null ? 'Glisse le niveau de ta bouteille' : 'bus aujourd’hui'}</small><p id="reste">${reste(niv)}</p>
  <div class="boutons">${essai === null ? `<button class="petit v" data-a="bouteille" data-id="finie">Bouteille finie</button>${b.reste < BOUTEILLE && b.dernier.jour !== J ? '<button class="petit" data-a="bouteille" data-id="neuve">Nouvelle bouteille</button>' : ''}` : `<button class="petit v" data-a="bouteille" data-id="valide">Verrouiller</button><button class="petit" data-a="bouteille" data-id="efface">Effacer</button>`}</div>${essai === null ? '' : `<div class="compte"><i style="animation-duration:${DELAI}ms;animation-delay:${essaiDepuis - Date.now()}ms"></i></div><small>Se verrouille tout seul</small>`}</div></div>`;
}
const boire = x => { essai = null; clearTimeout(minuteur); const a = S.ajouter({ type: 'bouteille', jour: J, ...x }, mtn()); lireTout(); rendre(true); toast(x.neuve ? 'Nouvelle bouteille.' : 'Eau verrouillée.', a.id); };
const enH = x => `${Math.floor(Math.round(x * 60) / 60)} h ${String(Math.round(x * 60) % 60).padStart(2, '0')}`;
const duJour = j => montreDu(A, j, S.relit('montre', null));
/** Budget sur la page Jour : hier, l'effet sur le mois, puis ce qui est possible aujourd'hui. */
function carteMatin() {
  const b = S.relit('budget', null); if (!b) return ''; const m = matin(b, J, heureLocale(mtn())), nom = x => new Date(x + '-15T12:00').toLocaleDateString('fr-FR', { month: 'long' }), e = m.effet, d = m.jour, maj = n => n[0].toUpperCase() + n.slice(1);
  const tete = `<div class="rang titre"><h2 class="pousse">Budget</h2>${surDuo ? `<button class="petit" data-a="montre">${cache() ? 'Voir' : 'Cacher'}</button>` : ''}<button class="petit" data-a="vue" data-id="budget">Détail</button></div>`;
  if (m.attente) return `<div class="carte budget">${tete}<p>Le brief d’hier arrive après la mise à jour de 8 h, quand ton PC est allumé.</p></div>`;
  const hier = m.hier.total ? `<p class="grand">${eur(m.hier.total)}</p><small>${m.hier.liste.slice(0, 3).map(o => `${h(o.nom)} ${eur(o.montant)}`).join(', ')}${m.hier.liste.length > 3 ? ` et ${m.hier.liste.length - 3} de plus` : ''}</small>` : `<p class="grand">${m.frais ? eur(0) : 'Rien reçu'}</p>${m.frais ? '' : '<small>Ton PC était peut-être éteint ce matin.</small>'}`;
  const part = n => cache() ? 0 : Math.max(0, Math.min(100, 100 * n / (e.total || 1))), mois = `${e.total ? `<div class="jauge duo2"><div style="width:${part(e.avant)}%"></div><div class="neuf" style="width:${Math.min(part(e.apres) - part(e.avant), 100)}%"></div></div>` : ''}<p>${m.hier.total ? `${maj(nom(e.mois))} passe de ${eur(e.avant)} à <b>${eur(e.apres)}</b>` : `${maj(nom(e.mois))} : <b>${eur(e.apres)}</b>`}${e.total ? `, sur ${eur(e.total)} prévus` : ' dépensés'}.</p>${e.parJour !== undefined && e.parJour !== e.parJourAvant ? `<small>Ton maximum par jour passe de ${eur(e.parJourAvant)} à ${eur(e.parJour)}.</small>` : ''}`;
  const puces = (l, c, f) => l.map(x => `<span class="${c}">${h(x.nom.split(/[,(]/)[0].trim())}${f(x)}</span>`).join('');
  const auj = d ? `<p class="grand">${d.mois <= 0 ? 'L’essentiel seulement' : `${eur(d.reste)} au maximum`}</p><small>${d.mois <= 0 ? `Le budget du mois est dépassé de ${eur(-d.mois)}.` : `${d.deja ? `${eur(d.deja)} déjà dépensés aujourd’hui. ` : ''}Reste ${eur(d.mois)} pour ${d.jours} jour${d.jours > 1 ? 's' : ''}.`}</small>
    ${d.oui.length ? `<p class="peut"><b>Tu peux</b>${puces(d.oui, 'oui', x => ` <small>reste ${eur(x.reste)}</small>`)}</p>` : ''}${d.non.length ? `<p class="peut"><b>Évite</b>${puces(d.non, 'non', x => x.raison === 'enveloppe finie' ? ' <small>fini</small>' : '')}</p>` : ''}${d.vital.length ? `<small class="note">${d.vital.map(x => h(x.nom.split(',')[0])).join(' et ')} : enveloppe finie, garde l’essentiel.</small>` : ''}${d.trou ? `<small class="note">Attention, ce mois est prévu avec ${eur(d.trou)} de trop par rapport à tes revenus.</small>` : ''}`
    : `<p><b>Pas de limite pour ${nom(J.slice(0, 7))}</b> : aucun budget n’est prévu ce mois-ci.</p><small>Repère : une journée habituelle, c’est ${eur(m.hier.habituel)}.${m.ensuite ? ` En ${nom(m.ensuite.mois)}, ce sera ${eur(m.ensuite.parJour)} par jour.` : ''}</small>`;
  return `<div class="carte budget">${tete}<section><h3>Hier</h3>${hier}</section><section><h3>Effet sur ton mois</h3>${mois}</section><section><h3>Aujourd’hui</h3>${auj}</section>${m.manque.length ? `<small class="manque">${m.manque.join(' et ')} n’a pas répondu : il peut manquer des dépenses.</small>` : ''}</div>`;
}
const lignesMontre = w => [w.sommeil && `${enH(w.sommeil)} de sommeil${w.profond ? `, dont ${enH(w.profond)} profond` : ''}`, w.pas && `${w.pas.toLocaleString('fr-FR')} pas`, w.repos && `pouls au repos ${nb(w.repos)}`, w.vfc && `VFC ${nb(w.vfc)} ms`].filter(Boolean);
function cartesSuivi() {
  const w = duJour(J), m = mesures(A, J), n = x => nb(Math.round(x * 100) / 100); m.sommeil ??= w.sommeil ?? null;
  return { eau: `<div class="carte cEau"><h2>Eau</h2>${carteEau(m.eau)}</div>`,
    prot: `<form class="carte" data-f="mesure" data-cle="proteines"><h2>Protéines</h2><p class="grand">${m.proteines === null ? 'Pas noté' : `${n(m.proteines)} g`}</p><div class="rang bas"><input name="v" type="number" inputmode="numeric" min="1" max="300" placeholder="Ajouter, en g" aria-label="Protéines en grammes" required><button class="petit v" aria-label="Ajouter">+</button></div></form>`,
    energie: `<div class="carte"><h2>Énergie</h2><p class="grand">${m.energie === null ? 'Pas noté' : `${m.energie} sur 5`}</p><div class="energie bas">${[1, 2, 3, 4, 5].map(i => `<button class="${m.energie >= i ? 'on' : ''}" data-a="energie" data-id="${i}" aria-label="Énergie ${i} sur 5" aria-pressed="${m.energie === i}">${i}</button>`).join('')}</div></div>`,
    nuit: w.sommeil ? '' : `<form class="carte" data-f="mesure" data-cle="sommeil"><h2>Sommeil</h2><p class="grand">${m.sommeil === null ? 'Pas noté' : enH(m.sommeil)}</p><div class="rang bas"><input name="v" type="number" inputmode="decimal" min="0" max="16" step="0.25" placeholder="Heures dormies" aria-label="Heures dormies" required><button class="petit v">OK</button></div></form>` };
}
/** Santé : une conclusion, puis chaque mesure par rapport à ta normale. Un jour sans donnée reste vide, jamais à zéro. */
const ent = x => Math.round(x).toLocaleString('fr-FR'), dix = x => nb(Math.round(x * 10) / 10), MES = { vfc: ['Variabilité cardiaque', 'ms', ent], repos: ['Pouls au repos', 'bpm', ent], souffle: ['Respiration', '/min', dix], oxygene: ['Oxygène', '%', ent] };
let courbe = 'vfc', infoVue = null;
const INFOS = {
  forme: 'Une estimation de ta récupération ce matin. Elle compte 40 % de variabilité cardiaque, 35 % de sommeil (100 = 8 h) et 25 % de pouls au repos. Pour le cœur, 75 veut dire « comme d’habitude ». C’est un calcul du hub, pas un avis médical.',
  vfc: 'Ton cœur ne bat pas comme un métronome : la variabilité cardiaque (VFC) mesure les petits écarts de temps entre deux battements, en millisecondes. Plus haute que d’habitude, tu es en général bien récupéré. Plus basse, ça peut venir de la fatigue, du stress, de l’alcool, d’un gros effort ou d’une mauvaise nuit. Elle change beaucoup d’une personne à l’autre : compare-la seulement à la tienne. Ici, c’est la moyenne de ta nuit.',
  repos: 'Tes battements par minute quand tu es calme. Plus bas que d’habitude, c’est souvent bon signe. Quelques battements de plus peuvent venir de la fatigue, de la chaleur, de l’alcool ou d’un début de maladie. Avec l’entraînement, il baisse souvent au fil des mois.',
  souffle: 'Ton nombre de respirations par minute pendant la nuit. Il bouge peu d’un jour à l’autre : c’est un écart net avec ta normale qui est intéressant, par exemple si tu couves quelque chose.',
  oxygene: 'La part de ton sang chargée en oxygène, en moyenne sur la journée. Elle se situe en général entre 95 et 100 %. La montre donne une estimation : un bracelet lâche ou un mouvement suffit à la fausser.',
  vo2: 'La quantité d’oxygène que ton corps peut utiliser à l’effort : un bon repère de ton endurance. La montre l’estime surtout pendant la marche ou la course en extérieur, donc pas tous les jours. Elle évolue sur des semaines.',
  sommeil: 'Le temps réellement dormi, siestes comprises, au jour du réveil. Profond : le corps récupère. Paradoxal : les rêves, utile à la mémoire. Léger : le reste, souvent la plus grande partie de la nuit. La montre estime ces phases, ne t’arrête pas à quelques minutes près.',
  pas: 'L’anneau compare tes pas à ta journée habituelle. Il se remplit au fil de la journée. Les minutes actives comptent à partir d’une marche rapide, et les kcal sont celles brûlées en bougeant, en plus de ce que ton corps dépense au repos.' };
const bi = (k, nom) => `<button class="i" data-a="info" data-id="${k}" aria-expanded="${infoVue === k}" aria-label="Explication : ${nom}">i</button>`, txt = k => infoVue === k ? `<p class="info">${INFOS[k]}</p>` : '';
const rond = (p, c, dedans, t = 120) => `<svg class="cadran" viewBox="0 0 120 120" width="${t}" height="${t}" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" stroke-opacity=".12" stroke-width="12"/>${p > 0 ? `<circle cx="60" cy="60" r="50" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${Math.min(1, p) * 314} 400" transform="rotate(-90 60 60)"/>` : ''}<text x="60" y="${dedans.length > 3 ? 67 : 72}" text-anchor="middle" font-size="${dedans.length > 5 ? 20 : dedans.length > 3 ? 23 : 36}">${dedans}</text></svg>`;
/** Dernier jour connu pour un test, sur 7 jours. Une valeur ancienne s'affiche toujours avec sa date. */
const dernierJour = test => Array.from({ length: 7 }, (_, i) => ajoute(J, -i)).find(test), leJour = j => j === ajoute(J, -1) ? 'Hier' : `Le ${+j.slice(8)}/${j.slice(5, 7)}`;
function carteForme() {
  const jf = dernierJour(j => forme(duJour, j)), f = jf && forme(duJour, jf); if (!f) return `<div class="carte forme"><div class="rang titre"><h2 class="pousse">Forme</h2>${bi('forme', 'score de forme')}</div>${txt('forme')}<p>Le score apparaît avec ta nuit, ton pouls au repos et ta variabilité cardiaque, après 5 jours de mesures de la montre.</p></div>`;
  const c = { haut: '#34c759', normal: '#ffb31a', bas: '#ff6b4a' }[f.ton], min = Object.entries(f.parts).sort((a, b) => a[1] - b[1])[0], n = { vfc: 'ta variabilité cardiaque', sommeil: 'ton sommeil', repos: 'ton pouls' };
  return `<div class="carte forme"><div class="rang titre"><h2 class="pousse">Forme</h2>${bi('forme', 'score de forme')}</div>${txt('forme')}<p>${jf !== J ? `${leJour(jf)}. J’attends les données d’aujourd’hui.` : min[1] >= 70 ? 'Tout est proche de ta normale.' : `Ce qui pèse le plus : ${n[min[0]]}.`}</p><div class="rang">${rond(f.score / 100, jf === J ? c : '#9a93a8', String(f.score), 132)}<div class="pousse">${[['Variabilité cardiaque', 'vfc'], ['Sommeil', 'sommeil'], ['Pouls au repos', 'repos']].map(([t, k]) => `<div class="part"><span>${t}</span><b>${f.parts[k]}</b><i><u style="width:${f.parts[k]}%"></u></i></div>`).join('')}</div></div><small>${f.provisoire ? `Provisoire : ${f.jours} jours connus sur 14` : 'Par rapport à tes 28 derniers jours'}</small></div>`;
}
function carteReperes() {
  const l = Object.keys(MES).map(k => [k, dernierJour(j => duJour(j)[k] !== undefined)]).filter(x => x[1]), vo = Array.from({ length: 28 }, (_, i) => ajoute(J, -i)).find(j => duJour(j).vo2); if (!l.length && !vo) return '';
  return `<div class="carte reperes"><h2>Tes repères</h2>${l.map(([k, jk]) => { const [t, u, f] = MES[k], val = duJour(jk)[k], n = norme(duJour, k, jk), p = n && place(val, n), x = n && Math.max(3, Math.min(97, 50 + 20 * (val - n.m) / n.e));
    return `<div class="repere"><button data-a="courbe" data-id="${k}" aria-pressed="${courbe === k}"><span class="rang"><span class="pousse">${t}<small>${jk !== J ? leJour(jk) : n ? { norme: '✓ Dans ta normale', haut: '↑ Au-dessus', bas: '↓ En dessous' }[p] : 'Normale connue après 5 jours'}</small></span><b>${f(val)}<small> ${u}</small></b></span>${n ? `<i class="axe"><u></u><s class="${p}" style="left:${x}%"></s></i>` : ''}</button>${bi(k, t)}${txt(k)}</div>`; }).join('')}${vo ? `<div class="rang vo"><span class="pousse">VO₂ max<small>Mesuré le ${+vo.slice(8)}/${vo.slice(5, 7)}</small></span><b>${nb(duJour(vo).vo2)}</b>${bi('vo2', 'VO₂ max')}</div>${txt('vo2')}` : ''}</div>`;
}
function carteCourbe() {
  const [t, u, f] = MES[courbe], js = Array.from({ length: 30 }, (_, i) => ajoute(J, i - 29)), tout = js.map(j => duJour(j)[courbe]), d = Math.min(23, Math.max(0, tout.findIndex(v => v !== undefined))), v = tout.slice(d), connus = v.filter(x => x !== undefined); if (connus.length < 3) return '';
  const n = norme(duJour, courbe, J), lo = Math.min(...connus, n?.bas ?? Infinity), hi = Math.max(...connus, n?.haut ?? -Infinity), e = (hi - lo) * .12 || 1, X = i => 34 + i * 278 / (v.length - 1), Y = x => 108 - 98 * (x - lo + e) / (hi - lo + 2 * e), pts = v.map((x, i) => x === undefined ? null : [X(i), Y(x)]).filter(Boolean), court = j => `${+j.slice(8)}/${j.slice(5, 7)}`;
  return `<div class="carte trace"><div class="rang"><h2 class="pousse">${t}</h2><small>${n ? `Ta normale : ${f(n.bas)} à ${f(n.haut)} ${u}` : ''}</small></div><svg class="courbe" viewBox="0 0 320 130" role="img" aria-label="${t}, ${v.length} derniers jours">${n ? `<rect x="34" y="${Y(n.haut)}" width="278" height="${Y(n.bas) - Y(n.haut)}" fill="#ffb31a" fill-opacity=".24" rx="6"/>` : ''}${[hi, lo].map(x => `<text x="28" y="${Y(x) + 4}" text-anchor="end">${f(x)}</text>`).join('')}<polyline points="${pts.map(p => p.join()).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${pts.map(([x, y], i) => i === pts.length - 1 ? `<circle cx="${x}" cy="${y}" r="6" fill="#6d4aff" stroke="#fff" stroke-width="2.5"/>` : v.length < 16 ? `<circle cx="${x}" cy="${y}" r="3"/>` : '').join('')}<text x="34" y="127">${court(js[d])}</text><text x="312" y="127" text-anchor="end">Aujourd’hui</text></svg></div>`;
}
const PH = [['leger', 'Léger', '#8ad4ff'], ['paradoxal', 'Paradoxal', '#1e90f0'], ['profond', 'Profond', '#4a35b8']];
function carteNuits() {
  const tous = Array.from({ length: 14 }, (_, i) => ajoute(J, i - 13)), js = tous.slice(Math.min(7, Math.max(0, tous.findIndex(j => duJour(j).sommeil)))), d = js.map(duJour), w = d.at(-1), n = norme(duJour, 'sommeil', J), max = Math.max(...d.map(x => x.sommeil ?? 0)); if (!max) return '';
  return `<div class="carte nuits"><div class="rang"><h2 class="pousse">Sommeil</h2><small>${n ? `D’habitude ${enH(n.m)}` : ''}</small>${bi('sommeil', 'sommeil')}</div>${txt('sommeil')}<p class="grand">${w.sommeil ? enH(w.sommeil) : 'Pas encore reçu'}</p><div class="barres">${d.map((x, i) => `<div class="${i === d.length - 1 ? 'auj' : ''}"><i style="height:${x.sommeil ? 100 * x.sommeil / max : 0}%">${x.sommeil ? PH.map(([k, , c]) => x[k] ? `<u style="flex:${x[k]};background:${c}"></u>` : '').join('') : ''}</i><small>${'DLMMJVS'[new Date(js[i] + 'T12:00').getDay()]}</small></div>`).join('')}</div><small class="leg">${[...PH].reverse().map(([k, t, c]) => `<span><i class="pt" style="background:${c}"></i>${t}${w[k] ? ` ${enH(w[k])}` : ''}</span>`).join('')}</small></div>`;
}
function carteActivite() {
  const w = duJour(J), n = norme(duJour, 'pas', J); if (w.pas === undefined && !n) return '';
  return `<div class="carte rang activite">${rond(w.pas === undefined ? 0 : n ? w.pas / n.m : 1, '#1e90f0', w.pas === undefined ? '…' : ent(w.pas), 112)}<div class="pousse"><div class="rang titre"><h2 class="pousse">Pas</h2>${bi('pas', 'pas')}</div>${txt('pas')}<small>${w.pas === undefined ? 'Pas encore reçus. ' : ''}${n ? `D’habitude ${ent(n.m)} sur la journée` : ''}</small><div class="trio">${[['km', dix, 'km'], ['exercice', ent, 'min actives'], ['etages', ent, 'étages'], ['actif', ent, 'kcal']].filter(([k]) => w[k] !== undefined).map(([k, f, u]) => `<span><b>${f(w[k])}</b><small>${u}</small></span>`).join('')}</div></div></div>`;
}
function carteSemaine() { const l = lundi(J), ss = seances(l), n = E.semaines[l] ?? 0;
  return `<div class="carte"><div class="rang"><h2 class="pousse">Ma semaine</h2><b>${n} / 5</b></div><div class="bande">${JRS.map((x, i) => { const j = ajoute(l, i), s = ss.find(z => z.jour === j); return `<div class="${j === J ? 'auj' : ''}"><i class="${s?.etat ?? 'repos'}">${s?.etat === 'faite' ? '✓' : ''}</i><span>${x}</span></div>`; }).join('')}</div></div>`; }
const teinte = r => r < 0.4 ? '#ff453a' : r < 0.8 ? '#ffb31a' : '#34c759';
function carteCorps() {
  const R = recuperation(A, +mtn()), connus = Object.values(R).some(x => x !== null), l = Object.entries(MUSCLES).filter(([m]) => R[m] !== null && R[m] < 1).sort((a, b) => R[a[0]] - R[b[0]]);
  const sil = (cote, nom, ms) => `<div class="sil" role="img" aria-label="Corps ${nom}"><img src="corps/${cote}.webp" alt="">${ms.filter(m => R[m] !== null).map(m => `<i style="background:${teinte(R[m])};--m:url(corps/${cote}-${m}.webp)"></i>`).join('')}</div>`;
  return `<div class="carte cCorps"><h2>Mes muscles</h2><div class="corps">${sil('face', 'de face', ['pecs', 'epaules', 'biceps', 'quadriceps'])}${sil('dos', 'de dos', ['dos', 'epaules', 'triceps', 'lombaires', 'fessiers', 'ischios'])}</div>
  ${connus ? `<div class="legende"><span style="--c:#ff453a">Fatigué</span><span style="--c:#ffb31a">Ça revient</span><span style="--c:#34c759">Prêt</span></div>${l.length ? `<div class="recup">${l.map(([m, n]) => `<span><b>${n}</b> ${Math.round(R[m] * 100)} %</span>`).join('')}</div>` : '<p>Tout est récupéré.</p>'}` : '<p>Se colore après ta première séance.</p>'}<p class="gris">Estimation d’après tes séances.</p></div>`;
}
const vueDroite = () => `${mode() === 'duo' && carteMatin() ? carteForme() : ''}${carteReperes()}${carteCourbe()}${carteNuits()}${carteActivite()}`;
/** Ce qui se note à la main, hors de la page Jour. */
function vueSuivi() {
  const js = Array.from({ length: 7 }, (_, i) => ajoute(J, i - 6)), v = js.map(j => mesures(A, j).eau), b = bouteille(A), max = Math.max(200, ...v.map(x => x ?? 0)), duJ = repasDu(A, J), c = cartesSuivi(); if (essai !== null && essai < b.reste) v[6] = (v[6] ?? 0) + b.reste - essai;
  return page('suivi', tete('Suivi du jour', v[6] ? `${litres(v[6])} d’eau.` : 'Rien bu de noté.', b.reste < BOUTEILLE || essai !== null ? `Il reste ${litres(essai ?? b.reste)} dans ta bouteille.` : 'Ta bouteille est pleine.'), { eau: c.eau,
    repas: `<div class="carte cRepas"><div class="rang"><h2 class="pousse">Repas</h2><button class="petit p" data-a="noter-repas">Noter un repas</button></div>${MOMENTS.map(([k, n]) => { const l = duJ.filter(x => x.moment === k); return `<div class="moment"><h3>${n}</h3>${l.map(x => `<button class="plat" data-a="noter-repas" data-id="${h(x.id)}"><span class="pousse">${h(x.texte)}</span>${x.proteines ? `<small>${x.proteines} g</small>` : ''}</button>`).join('')}${l.length ? '' : `<button class="vide" data-a="noter-repas" data-moment="${k}">Ajouter</button>`}</div>`; }).join('')}<p class="gris bas">Touche un repas pour le modifier. Les jours passés sont dans Agenda, vue Mois.</p></div>`, ...c,
    hist: `<div class="carte nuits"><h2>Eau, 7 derniers jours</h2><div class="barres">${v.map((x, i) => `<div class="${i === 6 ? 'auj' : ''}"><i style="height:${x ? 100 * x / max : 0}%">${x ? '<u style="flex:1;background:#1e90f0"></u>' : ''}</i><small>${JRS[(new Date(js[i] + 'T12:00').getDay() + 6) % 7]}<br>${x === null ? '–' : litres(x)}</small></div>`).join('')}</div></div>` }, ['eau', 'hist']);
}
const series = exo => A.filter(a => a.type === 'serie' && a.exo === exo);
function dernieres(exo, sauf) { const l = series(exo).filter(a => a.sess !== sauf), d = l.at(-1)?.sess; return l.filter(a => a.sess === d); }
function vueSeance() {
  const c = S.relit('encours', null);
  if (!c) { const s = seanceDu(J), futures = [0, 7].flatMap(n => seances(ajoute(lundi(J), n))).filter(x => x.jour > J && x.etat !== 'faite' && x.etat !== 'ratee').sort((a, b) => a.jour.localeCompare(b.jour)), proch = futures[0], cle = choisi ?? (s && s.etat !== 'faite' ? s.seance : proch?.seance ?? 'hautA'), p = PROGRAMME[cle];
    const quand = proch ? `${proch.jour === ajoute(J, 1) ? 'demain' : new Date(proch.jour + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long' })} à ${h(proch.heure)}` : '', apres = proch ? `Prochaine séance : ${PROGRAMME[proch.seance].nom}, ${quand}.` : '', recentes = A.filter(a => a.type === 'seance').slice(-6).reverse();
    return page('seance', tete('Séance', !s ? 'Repos aujourd’hui.' : s.etat === 'faite' ? 'Séance faite.' : `${PROGRAMME[s.seance].nom} aujourd’hui.`, s && s.etat !== 'faite' ? s.etat === 'rattrapage' ? 'À rattraper quand tu veux.' : `Prévue à ${h(s.heure)}.` : apres), {
      prog: `<div class="carte prog"><h2>Programme</h2><select data-c="seance" aria-label="Séance">${Object.entries(PROGRAMME).map(([k, v]) => `<option value="${k}" ${k === cle ? 'selected' : ''}>${v.nom}</option>`).join('')}</select>
      <div class="liste">${p.distance ? '<div class="ligne"><span class="pousse">Natation</span><b>2,5 km</b></div>' : p.exercices.map(x => { const but = prochaineCharge(dernieres(x.id), x.pas); return `<div class="ligne"><span class="pousse">${h(x.nom)}<small>${x.series} × 8 à 12</small></span><span class="gris">${but ? `Objectif ${nb(but.charge)} kg × ${but.reps}` : 'Première fois'}</span></div>`; }).join('')}</div>
      <p class="gris">Les deux premières semaines, garde environ 3 répétitions de marge.</p><div class="rang bas"><button class="p pousse" data-a="commencer" data-id="${cle}">Commencer</button><button data-a="commencer" data-id="${cle}" data-courte="1">Courte</button></div></div>`,
      corps: carteCorps(), semaine: carteSemaine(),
      recent: `<div class="carte nuits"><h2>Séances récentes</h2>${recentes.map(a => { const d = detail(a, A); return `<div class="ligne"><span class="pousse">${h(PROGRAMME[a.seance]?.nom ?? a.seance)}</span><span class="gris">${d.metres ? `${d.metres.toLocaleString('fr-FR')} m, ` : d.minutes ? `${d.minutes} min, ` : ''}${court(a.jour)}</span></div>`; }).join('') || '<p>Ta première séance apparaîtra ici.</p>'}</div>` }, ['prog', 'semaine']); }
  const p = PROGRAMME[c.seance];
  if (p.distance) return moities(`${tete('Séance en cours', 'Natation.', 'Note la distance et le temps en sortant de l’eau.')}<form data-f="natation" class="carte"><label>Distance en mètres<input name="d" type="number" inputmode="numeric" min="50" max="10000" step="50" value="${c.courte ? 1250 : 2500}" required></label><label>Temps en minutes<input name="m" type="number" inputmode="decimal" min="1" max="300" step="0.1" required></label><button class="v" style="width:100%;margin-top:12px">Terminer</button></form>`, '<button data-a="abandon">Quitter sans terminer</button>');
  const liste = p.exercices.filter(x => !c.passes.includes(x.id));
  const cartes = liste.map(x => { const der = dernieres(x.id, c.sess), but = prochaineCharge(der, x.pas), ok = series(x.id).filter(a => a.sess === c.sess);
    return `<div class="carte"><div class="rang"><h2 class="pousse">${h(x.nom)}</h2><button class="petit" data-a="douleur" data-id="${x.id}">Douleur</button></div><p class="gris">${but ? `Objectif ${nb(but.charge)} kg × ${but.reps}. Dernière fois ${nb(der[0].charge)} kg × ${der.map(s => s.reps).join(', ')}` : 'Première fois : choisis une charge facile à contrôler.'}</p>
    ${Array.from({ length: x.series }, (_, i) => { const f = ok.find(a => a.n === i), pre = ok.at(-1); return f ? `<div class="serie ok"><span>Série ${i + 1}</span><span>${nb(f.charge)} kg</span><span>× ${f.reps}</span><button class="petit" data-a="annuler" data-id="${f.id}">Annuler</button></div>`
      : `<form class="serie" data-f="serie" data-exo="${x.id}" data-n="${i}"><span>Série ${i + 1}</span><input name="c" type="number" inputmode="decimal" step="0.5" min="0" max="500" required aria-label="Charge en kg" placeholder="kg" value="${pre?.charge ?? but?.charge ?? ''}"><input name="r" type="number" inputmode="numeric" min="1" max="100" required aria-label="Répétitions" value="${but?.reps ?? 10}"><button class="v petit">OK</button></form>`; }).join('')}</div>`; }), n = etale() ? Math.ceil(cartes.length / 2) : cartes.length;
  const nf = liste.reduce((t, x) => t + Math.min(x.series, series(x.id).filter(a => a.sess === c.sess).length), 0), nt = liste.reduce((t, x) => t + x.series, 0), titre = tete('Séance en cours', `${p.nom}.`, `${nf} série${s_(nf)} sur ${nt}.`, '<span class="carte" id="repos" hidden></span>'), fin = '<button class="p" data-a="terminer">Terminer la séance</button><button data-a="abandon">Quitter sans terminer</button>';
  if (mode() === 'pc') return `${titre}<div class="grille g-cours">${cartes.join('')}</div><div class="rang fin">${fin}</div>`;
  return moities(`${titre}${cartes.slice(0, n).join('')}`, `${cartes.slice(n).join('')}${fin}`);
}
let moisVu = null, jourVu = null;
const minsec = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
function carteJour(j) {
  const faites = A.filter(a => a.type === 'seance' && a.jour === j), prevue = seances(lundi(j)).filter(s => s.jour === j && s.etat !== 'faite'), m = mesures(A, j), notes = [m.eau !== null && `${litres(m.eau)} d’eau`, m.proteines !== null && `${nb(m.proteines)} g de protéines`, m.sommeil !== null && `${nb(m.sommeil)} h de sommeil`, m.energie !== null && `énergie ${m.energie}/5`].filter(Boolean), tenue = lignesMontre(duJour(j)), mange = repasDu(A, j);
  const une = s => { const d = detail(s, A); return `<div class="fait-le"><h3>${h(PROGRAMME[s.seance]?.nom ?? s.seance)}</h3>${d.metres ? `<p>${d.metres.toLocaleString('fr-FR')} m${d.secondes ? ` en ${minsec(d.secondes)}, soit ${minsec(d.allure)} aux 100 m` : ''}</p>` : d.minutes ? `<p>${d.minutes} min, d’après ta montre</p>` : ''}${d.exercices.map(x => `<p><b>${h(x.nom)}</b> ${x.series.map(z => `${nb(z.charge)} kg × ${z.reps}`).join(', ')}</p>`).join('')}${s.seance !== 'natation' && !d.exercices.length ? `<p class="gris">Charges non notées.</p><button class="petit" data-a="charges" data-id="${s.seance}" data-jour="${j}">Ajouter mes charges</button>` : ''}</div>`; };
  const ev = [...evLe(j), ...autres(j)];
  return `<div class="carte"><h2>${h(jolie(j))}</h2>${faites.map(une).join('')}${prevue.map(s => `<p>${h(PROGRAMME[s.seance].nom)}, ${s.etat === 'ratee' ? 'manquée' : `prévue à ${h(s.heure)}`}</p>`).join('')}${ev.map(e => `<p>${h(e.heure ?? '')} ${h(e.titre)}</p>`).join('')}${mange.length ? `<div class="fait-le"><h3>Repas</h3>${MOMENTS.flatMap(([k, n]) => mange.filter(x => x.moment === k).map(x => `<p><b>${n}</b> ${h(x.texte)}${x.proteines ? `, ${x.proteines} g de protéines` : ''}</p>`)).join('')}</div>` : ''}${notes.length ? `<p class="gris">Suivi : ${notes.join(', ')}.</p>` : ''}${tenue.length ? `<p class="gris">Montre : ${tenue.join(', ')}.</p>` : ''}${mange.length + tenue.length + faites.length + prevue.length + ev.length + notes.length ? '' : '<p>Rien ce jour-là.</p>'}</div>`;
}
function vueMois() {
  const [a, m] = J.split('-').map(Number), p = new Date(a, m - 1 + moisVu, 1, 12), un = jourLocal(p), mois = un.slice(0, 7), d = lundi(un), C = [], cache2 = {};
  for (let i = 0; i < 42 && (i < 7 || ajoute(d, i - i % 7).slice(0, 7) <= mois); i++) { const j = ajoute(d, i), l = lundi(j), s = (cache2[l] ??= seances(l)).filter(x => x.jour === j), n = evLe(j).length + autres(j).filter(e => !/^anniversaire d/i.test(e.titre)).length;
    C.push(`<button class="jm ${j === J ? 'auj' : ''} ${j === jourVu ? 'vu' : ''} ${j.slice(0, 7) !== mois ? 'hors' : ''}" data-a="voir-jour" data-id="${j}" aria-label="${h(jolie(j))}"><span>${+j.slice(8)}</span>${s.map(x => `<i class="${x.etat}" title="${h(PROGRAMME[x.seance].nom)}">${x.etat === 'faite' ? '✓' : ''}</i>`).join('')}${mode() === 'pc' ? [...s.map(x => `<em class="${x.etat}">${h(PROGRAMME[x.seance].nom)}</em>`), ...[...evLe(j), ...autres(j)].map(e => `<em${e.travail ? ' class="travail"' : ''}>${h(e.titre.replace(/^Anniversaire (de |d’|d')/i, '🎂 '))}</em>`)].slice(0, 3).join('') : ''}${mode() === 'pc' ? (k => k > 0 ? `<small>+${k}</small>` : '')(s.length + evLe(j).length + autres(j).length - 3) : n ? `<small>${n}</small>` : ''}</button>`); }
  const tot = Object.values(cache2).flat().filter((x, i, t) => x.jour.startsWith(mois)), f = tot.filter(x => x.etat === 'faite').length;
  const av = tot.filter(x => x.etat === 'prevue' || x.etat === 'rattrapage').length, nomMois = p.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return page('mois', tete('Agenda', `${h(nomMois[0].toUpperCase() + nomMois.slice(1))}.`, `${f} séance${s_(f)} faite${s_(f)}, ${av} encore prévue${s_(av)}.`, '<button data-a="mois" data-id="-1" aria-label="Mois précédent">‹</button><button data-a="mois" data-id="1" aria-label="Mois suivant">›</button><button data-a="cal" data-id="semaine">Semaine</button>'), {
    mois: `<div class="carte cMois"><div class="mois">${JRS.map(x => `<b>${x}</b>`).join('')}${C.join('')}</div><p class="gris">${mode() === 'pc' ? 'Séances : vert faite, jaune prévue, rouge manquée. Clique sur un jour pour le détail.' : '✓ faite, jaune prévue, rouge manquée. Le petit chiffre : tes rendez-vous.'}</p></div>`, jour: carteJour(jourVu ?? J) }, ['mois']);
}
function vueAgenda() {
  if (moisVu !== null) return vueMois();
  const d = ajoute(lundi(J), sem * 7), ss = seances(d), C = { natation: 'rgba(30,144,240,.38)' };
  const js = JRS.map((_, i) => ajoute(d, i)), nr = js.reduce((t, j) => t + evLe(j).length + autres(j).length, 0), nf = ss.filter(x => x.etat === 'faite').length, np = ss.filter(x => x.etat === 'prevue' || x.etat === 'rattrapage').length;
  const titre = tete('Agenda', sem === 0 ? 'Cette semaine.' : sem === 1 ? 'La semaine prochaine.' : `Semaine du ${court(d)}.`, [np && `${np} séance${s_(np)} à faire`, nf && `${nf} faite${s_(nf)}`, `${nr || 'aucun'} rendez-vous`].filter(Boolean).join(', ') + '.', '<button data-a="sem" data-id="-1" aria-label="Semaine précédente">‹</button><button data-a="sem" data-id="0">Auj.</button><button data-a="sem" data-id="1" aria-label="Semaine suivante">›</button><button data-a="cal" data-id="mois">Mois</button>');
  const saisie = `<form data-f="phrase" class="rang tete"><input name="t" placeholder="Dentiste jeudi 18h, rappel 1h avant" aria-label="Ajouter à l’agenda" required><button class="p">Ajouter</button></form>${choisi?.ref || choisi?.seance ? editeur(d, ss) : ''}`;
  const jours = JRS.map((n, i) => { const j = ajoute(d, i); return `<div class="jr ${j === J ? 'auj' : ''}" data-jour="${j}"><h3>${n} ${+j.slice(8)}</h3>
    ${ss.filter(s => s.jour === j).map(s => `<button class="ev" draggable="${s.etat !== 'faite'}" data-a="edit" data-seance="${s.seance}" style="background:${s.etat === 'faite' ? 'rgba(52,199,89,.4)' : C[s.seance] ?? 'rgba(255,69,58,.38)'}">${h(s.heure)} ${PROGRAMME[s.seance].nom}${{ faite: ' : fait', ratee: ' : manquée', rattrapage: ' : à rattraper' }[s.etat] ?? ''}</button>`).join('')}
    ${E.quetes.filter(q => due(q, j)).map(q => `<div class="ev" style="background:var(--champ)">${h(q.titre)}</div>`).join('')}
    ${evLe(j).map(e => `<button class="ev" draggable="${!e.annuel}" data-a="edit" data-ref="${h(e.ref)}" style="background:${e.annuel ? 'rgba(255,80,150,.34)' : 'rgba(109,74,255,.26)'}">${h(e.heure ?? '')} ${h(e.titre)}</button>`).join('')}
    ${autres(j).map(e => `<div class="ev outlook${e.travail ? ' travail' : ''}">${h(e.heure ?? '')} ${h(e.titre)}</div>`).join('')}</div>`; });
  if (mode() === 'tel') return `${titre}${saisie}<div class="sem">${jours.join('')}</div>${pied()}`;
  const suite = []; for (let i = 7; i < 60 && suite.length < 8; i++) { const j = ajoute(d, i), s = i < 14 ? seances(ajoute(d, 7)).filter(x => x.jour === j).map(x => ({ titre: PROGRAMME[x.seance].nom, c: C[x.seance] ?? 'rgba(255,69,58,.38)' })) : [];
    for (const e of [...s, ...evLe(j), ...autres(j).filter(e => !/^anniversaire d/i.test(e.titre))]) suite.push(`<div class="ev${e.travail ? ' travail' : ''}" ${e.travail ? '' : `style="background:${e.c ?? 'var(--champ)'}"`}>${+j.slice(8)}/${j.slice(5, 7)} ${h(e.titre)}</div>`); }
  if (mode() === 'pc') return page('agenda', titre, { sem: `<div class="sem">${jours.join('')}</div>`, ajout: `<div class="carte"><h2>Ajouter</h2>${saisie}</div>`, suite: `<div class="carte nuits"><h2>Ensuite</h2>${suite.join('') || '<p>Rien de prévu.</p>'}</div>` });
  return moities(`${titre}<div class="sem">${jours.slice(0, 4).join('')}</div>`, `${saisie}<div class="sem">${jours.slice(4).join('')}<div class="jr suite"><h3>Ensuite</h3>${suite.join('') || '<p class="gris">Rien de prévu.</p>'}</div></div>`);
}
function editeur(d, ss) { const s = choisi.seance && ss.find(x => x.seance === choisi.seance), e = choisi.ref && evenements().find(x => x.ref === choisi.ref), x = s || e; if (!x) return '';
  return `<form class="carte edition" data-f="edit"><h2>${h(s ? PROGRAMME[s.seance].nom : e.titre)}</h2>${e ? `<input name="titre" value="${h(e.titre)}" aria-label="Titre" required>` : ''}<div class="rang" style="margin:8px 0"><input type="date" name="jour" value="${x.jour}" aria-label="Jour" ${s ? `min="${d}" max="${ajoute(d, 6)}"` : ''} required><input type="time" name="heure" value="${x.heure ?? ''}" aria-label="Heure" ${s ? 'required' : ''}></div><div class="rang"><button class="v pousse">Enregistrer</button>${e ? '<button type="button" data-a="suppr-ev">Supprimer</button>' : ''}<button type="button" data-a="ferme">Fermer</button></div></form>`; }
function vueProgres() {
  const N = E.niveau, D = [['force', 'Force', '--rouge'], ['endurance', 'Endurance', '--bleu'], ['finances', 'Finances', '--jaune'], ['quotidien', 'Quotidien', '--vert']], but = { bebe: [5000, 'Voltécoa'], ado: [20000, 'Voltzalcoatl'] }[E.stade];
  const R = [['couche', 'Développé couché'], ['squat', 'Squat'], ['roumain', 'Soulevé de terre roumain'], ['rowing', 'Rowing']].map(([id, nom]) => [nom, rangAcquis(meilleures(id), 'charge')]);
  const parS = {}; for (const a of series('tractions')) parS[a.sess] = (parS[a.sess] ?? 0) + a.reps; R.push(['Tractions', rangAcquis(Object.values(parS), 'reps')]);
  R.push(['Natation 2,5 km', rangAcquis(A.filter(a => a.type === 'seance' && a.seance === 'natation' && a.metres >= 2500).map(a => a.secondes * 2500 / a.metres), 'temps')]);
  const ls = Array.from({ length: 8 }, (_, i) => ajoute(lundi(J), 7 * (i - 7)));
  return page('progres', tete('Progrès', `Niveau ${N.n}.`, `Encore ${N.pour - N.dans} XP avant le niveau ${N.n + 1}.`), {
    niveau: `<div class="carte nuits"><h2>Niveau général</h2><div class="rang">${rond(N.dans / N.pour, '#6d4aff', String(N.n), 132)}<div class="pousse"><p class="grand">${E.xp.toLocaleString('fr-FR')} XP</p>${but ? `<small>${but[1]} à ${but[0].toLocaleString('fr-FR')} XP</small>` : ''}</div></div></div>`,
    pouvoirs: `<div class="carte"><h2>Mes pouvoirs</h2><div class="ronds">${D.map(([k, nom, c]) => { const v = niveau(E.domaines[k]); return `<div>${rond(v.dans / v.pour, `var(${c})`, String(v.n), 96)}<b>${nom}</b></div>`; }).join('')}</div></div>`,
    semaines: `<div class="carte trace"><div class="rang"><h2 class="pousse">Mes semaines</h2><small>Objectif 4 séances</small></div><div class="barres">${ls.map((l, i) => { const x = E.semaines[l] ?? 0; return `<div class="${i === 7 ? 'auj' : ''}"><i style="height:${Math.min(100, 20 * x)}%">${x ? `<u style="flex:1;background:${x >= 4 ? 'var(--vert)' : 'var(--jaune)'}"></u>` : ''}</i><small>${court(l)}<br>${x}</small></div>`; }).join('')}</div><div class="rang bas"><span class="pousse">Série : ${E.serie} semaine${s_(E.serie)}. ${E.jokers} joker${s_(E.jokers)} ce mois-ci.</span>${E.jokers > 0 ? '<button class="petit" data-a="joker">Utiliser</button>' : ''}</div></div>`,
    rangs: `<div class="carte"><h2>Mes rangs</h2>${R.map(([nom, r]) => `<div class="ligne"><span class="pousse">${nom}</span><b class="${r ? '' : 'gris'}">${r ? `${r.nom} ${r.palier}` : 'À venir'}</b></div>`).join('')}</div>` }, ['niveau', 'pouvoirs']);
}
const meilleures = id => { const m = {}; for (const a of series(id)) m[a.sess] = Math.max(m[a.sess] ?? 0, force1(a.charge, a.reps)); return Object.values(m); };
const carteNuage = () => { if (S.estDemo) return ''; const d = S.relit('derniere', null), e = N.etatNuage;
  return `<div class="carte"><h2>OneDrive et Outlook</h2><p>${e.erreur ? h(e.erreur) : e.enCours ? 'Synchro en cours…' : !N.relie() ? 'Pas encore connecté. Le hub n’écrira que dans OneDrive/Hub et dans un agenda « Hub ».' : d ? `À jour, ${new Date(d).toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'Connecté.'}</p>
  <div class="rang" style="margin-top:8px">${!N.relie() || e.erreur === 'Il faut te reconnecter.' ? '<button class="p" data-a="connecter">Se connecter</button>' : '<button data-a="synchro">Synchroniser</button><button class="petit x" data-a="deconnecter">Déconnecter</button>'}</div></div>`; };
/** Chaque source, sa dernière donnée, et quoi faire en cas de souci. */
function sources() { const b = S.relit('budget', null), x = S.relit('montre', null), w = A.filter(a => a.source === 'sante' || a.type === 'montre').map(a => a.jour).sort().at(-1);
  return `<div class="carte"><h2>Mes sources</h2>${b ? b.banques.map(x => `<p><b>${h(x.nom)}</b> ${x.ok ? `à jour, dernière opération le ${court(x.derniere)}.` : 'n’a pas répondu. Nouvel essai demain à 8 h, PC allumé.'}</p>`).join('') : '<p><b>Banques</b> pas encore lues.</p>'}<p><b>Apple Santé</b> ${x ? `export du ${court(jourLocal(new Date(x.date)))} à ${heureLocale(new Date(x.date))}.${mtn() - new Date(x.date) > 1296e5 ? ' Plus rien depuis plus d’un jour et demi : ouvre Health Data Export sur l’iPhone.' : ''}${x.seances ? ` ${x.seances} séance(s) reçue(s), pas encore lues par le hub.` : ''}` : w ? `dernière donnée reçue le ${court(w)}.` : 'pas encore reliée à ton iPhone.'}</p></div>`; }
const vueReglages = () => page('reglages', tete('Paramètres', 'Paramètres.', S.relit('derniere', null) ? 'Tout ce qui alimente ton hub.' : 'Commence par te connecter.'), { quetes: `<div class="carte"><h2>Mes quêtes</h2>${E.quetes.filter(q => !q.supprimee && (q.jours || q.le >= J)).map(q => `<div class="rang" style="margin-top:6px"><span class="pousse">${h(q.titre)}</span><button class="petit" data-a="repete" data-id="${h(q.ref)}">${q.jours ? 'Tous les jours' : 'Une fois'}</button><button class="petit" data-a="suppr-q" data-id="${h(q.ref)}">Supprimer</button></div>`).join('') || '<p>Aucune pour l’instant.</p>'}</div>`, nuage: carteNuage(), sources: S.estDemo ? '' : sources(), anniv: `<form class="carte" data-f="anniv"><h2>Ajouter un anniversaire</h2><div class="rang" style="margin-top:8px"><input name="n" placeholder="Prénom" aria-label="Prénom" required><input type="date" name="j" aria-label="Date" required><button class="p">OK</button></div></form>`, pause: `<div class="carte"><h2>Pause</h2><p>Malade ou en vacances : la série est gelée et Voltli ne boude pas.</p><button data-a="pause" style="margin-top:8px">${E.enPause ? 'En pause' : 'Mettre en pause 7 jours'}</button></div>`, sauve: `<div class="carte"><h2>Sauvegarde</h2><p>${A.length} actions sur cet appareil.${E.erreurs ? ` ${E.erreurs} ligne(s) illisible(s), conservées.` : ''} </p>${window.Pont ? '' : '<button data-a="export" style="margin-top:8px">Télécharger mes données</button>'}</div>` }, ['quetes', 'anniv', 'pause']);
const avis = () => { const b = S.relit('budget', null); return b && brief(b, J, heureLocale(mtn()), eur); }, TONS = { bon: 'rgba(52,199,89,.22)', haut: 'rgba(255,170,150,.3)', attente: 'transparent' };
function vueBudget() {
  const b = S.relit('budget', null), ouvrir = '<button data-a="ouvrir-budget">Ouvrir Mon budget</button>';
  if (!b) return moities(`${tete('Budget', 'Pas encore de budget.', '')}<div class="carte"><p>${N.relie() ? 'Je lis « Mon budget » à la prochaine synchro.' : 'Connecte le hub à OneDrive dans Paramètres pour voir ton budget ici.'}</p></div>`, ouvrir);
  const p = pointBudget(b, J), mois = m => new Date(m + '-15T12:00').toLocaleDateString('fr-FR', { month: 'long' }), pl = p.plan, sv = b.plans[b.suivant], E2 = [...b.enveloppes, { id: 'especes', icone: '💶', nom: 'Retraits d’espèces' }, { id: 'autres', icone: '❔', nom: 'Non classé' }, { id: 'fixe', icone: '📌', nom: 'Abonnements, charges' }];
  const vieux = (Date.now() + decal - new Date(b.maj)) > 864e5, lignes = E2.filter(e => p.cats[e.id] || pl?.env[e.id]).map(e => ({ ...e, v: p.cats[e.id] ?? 0, max: pl?.env[e.id] ?? 0 })).sort((x, y) => y.v - x.v), haut = Math.max(1, ...lignes.map(l => l.v));
  const barre = l => { const trop = pl && l.v > l.max; return `<div class="env"><span class="pousse">${l.icone} ${h(l.nom)}</span><b>${eur(l.v)}${pl ? ` / ${eur(l.max)}` : ''}</b><div class="jauge"><div style="width:${cache() ? 0 : Math.min(100, 100 * l.v / (pl ? l.max || 1 : haut))}%;background:var(${trop ? '--rouge' : '--vert'})"></div></div></div>`; };
  const a = avis(), js = Array.from({ length: +J.slice(8) }, (_, i) => `${J.slice(0, 8)}${String(i + 1).padStart(2, '0')}`), t = js.map(j => b.ops.filter(o => o.jour === j).reduce((n, o) => n + o.montant, 0)), tri = [...t].sort((x, y) => y - x), plafond = Math.max(50, tri[2] ?? tri[0]) * 1.15;
  return page('budget', tete('Budget', `${h(a.titre)}.`, cache() ? 'Montants cachés.' : h(a.lignes[0] ?? ''), `${surDuo ? `<button class="petit" data-a="montre">${cache() ? 'Voir les montants' : 'Cacher'}</button>` : ''}${ouvrir}`), {
    mois: `<div class="carte" style="--tinte:${TONS[a.ton]}"><h2>Dépensé en ${mois(J.slice(0, 7))}</h2><p class="grand">${eur(p.depense)}</p>${pl ? `<div class="jauge"><div style="width:${cache() ? 0 : Math.min(100, 100 * p.depense / (pl.total || 1))}%;background:var(${p.reste < 0 ? '--rouge' : '--vert'})"></div></div><p>${p.reste < 0 ? `Dépassé de ${eur(-p.reste)}, sur ${eur(pl.total)} prévus.` : `Reste ${eur(p.reste)} sur ${eur(pl.total)}, soit ${eur(p.parJour)} par jour.`}</p>` : `<small>Pas de budget prévu ce mois-ci</small>`}${a.lignes.slice(1).map(x => `<p class="gris">${h(x)}</p>`).join('')}</div>`,
    hier: `<div class="carte"><div class="rang"><h2 class="pousse">Hier</h2><b>${eur(p.totalHier, 2)}</b></div>${p.hier.map(o => `<div class="ligne"><span class="pousse">${h(o.nom)}</span><b>${eur(o.montant, 2)}</b></div>`).join('') || '<p>Aucune dépense reçue pour l’instant.</p>'}</div>`,
    jours: `<div class="carte trace"><h2>Jour par jour</h2>${cache() ? '<p>Montants cachés.</p>' : `<div class="barres fines">${t.map((x, i) => `<div class="${i === t.length - 1 ? 'auj' : ''}"><i title="${court(js[i])} : ${eur(x, 2)}" style="height:${x > 0 ? Math.max(4, Math.min(100, 100 * x / plafond)) : 0}%">${x > 0 ? `<u style="flex:1;background:${x > plafond ? 'repeating-linear-gradient(45deg,#ff453a 0 6px,#ff9a8f 6px 12px)' : i === t.length - 2 ? '#6d4aff' : 'var(--jaune)'}"></u>` : ''}</i><small>${i % 5 === 0 || i === t.length - 1 ? i + 1 : '&nbsp;'}</small></div>`).join('')}</div><small>Hier en violet.${tri[0] > plafond ? ` Barre rayée : hors échelle, jusqu’à ${eur(tri[0])}.` : ''}</small>`}</div>`,
    cats: `<div class="carte"><h2>Par catégorie</h2>${lignes.map(barre).join('') || '<p>Rien ce mois-ci.</p>'}</div>`,
    banques: `<div class="carte"><h2>Mes banques</h2>${b.banques.map(x => `<div class="ligne" style="--pt:var(${x.ok ? '--vert' : '--rouge'})"><i class="puce"></i><span class="pousse">${h(x.nom)}<small>${x.ok ? 'À jour' : 'Dernier essai raté'}</small></span><span class="gris">${court(x.derniere)}</span></div>`).join('')}${sv ? `<div class="ligne"><span class="pousse">Prévu en ${mois(b.suivant)}<small>Dont ${eur(sv.fixes)} de charges fixes</small></span><b>${eur(sv.total + sv.fixes)}</b></div>` : ''}<p class="gris">${vieux ? 'Attention, données de plus de 24 h : ' : 'Données du '}${new Date(b.maj).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}. Les achats Amex n’arrivent que si tu importes le relevé.</p></div>` }, ['mois', 'hier', 'banques']);
}
const V = { droite: vueDroite, suivi: vueSuivi, budget: vueBudget, seance: vueSeance, agenda: vueAgenda, progres: vueProgres, reglages: vueReglages };
const dessineJour = () => { const z = $('#jour'), y = z.scrollTop; z.innerHTML = vueJour(); z.scrollTop = y; };
/** Voltli se balade de gauche à droite sur le bord bas, sous les panneaux. Le flou n'est recalculé que pendant qu'il bouge. */
let humeurVue = 'tranquille', marche, ou = innerWidth * .4, enMarche = false, versGauche = false;
/** Avance pendant un cycle de marche de 640 ms, en part de la taille (donnée par outils/marche.py) : les pattes ne glissent pas. */
const MARCHE = { bebe: .355, ado: .372 };
for (const k in MARCHE) new Image().src = `mascotte/${k}-marche.webp`;
function mascotte() {
  const hu = humeurVue = humeurActuelle(quetesDuJour(), seanceDu(J)), src = `mascotte/${enMarche && MARCHE[E.stade] ? `${E.stade}-marche` : eclot > Date.now() ? 'oeuf-eclosion' : E.stade === 'oeuf' ? 'oeuf-tranquille' : `${E.stade}-${hu}`}.webp`, i = $('#masc img');
  $('#masc span').style.scale = (versGauche !== (E.stade === 'ado' && !enMarche)) && (enMarche || E.stade === 'ado') ? '-1 1' : '1 1'; // de profil, le grand regarde à gauche au repos
  if (i.getAttribute('src') !== src) i.src = src; // sinon l'animation repartirait à zéro
}
/** Le flou coûte cher : seuls les panneaux proches de Voltli l'ont, derrière les autres il n'y a que le fond. */
function floute() {
  const z = $('#masc').getBoundingClientRect(), m = 90;
  document.querySelectorAll('.carte,.jr').forEach(e => { const b = e.getBoundingClientRect(); e.classList.toggle('flou', b.width > 0 && b.left < z.right + m && b.right > z.left - m && b.top < z.bottom + m && b.bottom > z.top - m); });
}
let suivi, pas; addEventListener('scroll', () => { suivi ??= setTimeout(() => { suivi = null; floute(); }, 80); }, true);
function promene(vite) {
  const m = $('#masc'), t = innerWidth < 1000 ? 120 : 140, dort = humeurVue === 'dort' || document.body.classList.contains('nuit') || E.stade === 'oeuf'; m.style.setProperty('--t', t + 'px');
  const W = innerWidth - t, pas0 = (Math.random() < .5 ? -1 : 1) * (.12 + Math.random() * .25) * W, x = dort ? W * .92 : vite ? Math.min(ou, W) : ou + pas0 < 0 || ou + pas0 > W ? ou - pas0 : ou + pas0, d = Math.abs(x - ou); if (dort && !vite && d < 4) return;
  const duree = vite ? 0 : d / (MARCHE[E.stade] ? MARCHE[E.stade] * t / .64 : 80); m.style.transitionDuration = duree + 's'; m.style.transform = `translateX(${x}px)`; if (d > 1) versGauche = x < ou; ou = x;
  clearTimeout(marche); clearInterval(pas); const fini = () => { enMarche = false; mascotte(); m.classList.remove('marche'); clearInterval(pas); floute(); };
  if (vite) fini(); else { enMarche = true; mascotte(); m.classList.toggle('marche', !MARCHE[E.stade]); pas = setInterval(floute, 200); marche = setTimeout(fini, duree * 1000); }
}
setInterval(() => { if (!document.hidden) promene(); }, 16000); addEventListener('resize', () => promene(true));
/** Voile flou : le menu ou la saisie d'un repas s'ouvre par-dessus la page. */
let m0 = null, dessus = null;
function ouvre(quoi) {
  dessus = quoi; const r = document.documentElement; r.classList.toggle('menu', quoi === 'menu'); r.classList.toggle('feuille', quoi === 'feuille');
  $('#burger').setAttribute('aria-expanded', quoi === 'menu'); $('#burger').setAttribute('aria-label', quoi ? 'Fermer' : 'Ouvrir le menu'); $('#nav').inert = quoi !== 'menu'; $('#feuille').inert = quoi !== 'feuille'; $('#cadre').inert = !!quoi;
  if (quoi === 'menu') $('#nav .on')?.focus({ preventScroll: true });
}
let plat = null;
/** Formulaire d'un repas. Il n'est pas redessiné pendant la saisie. */
function dessineFeuille() {
  const { id, moment, jour, texte, proteines } = plat, hab = id ? [] : habituels(A, moment);
  $('#feuille').innerHTML = `<form data-f="repas"><h2>${id ? 'Modifier le repas' : 'Noter un repas'}</h2>
  <div class="segments">${MOMENTS.map(([k, n]) => `<button type="button" data-a="plat" data-moment="${k}" aria-pressed="${k === moment}">${n}</button>`).join('')}</div>
  <div class="segments deux">${[[J, 'Aujourd’hui'], [ajoute(J, -1), 'Hier']].map(([j, n]) => `<button type="button" data-a="plat" data-jour="${j}" aria-pressed="${j === jour}">${n}</button>`).join('')}</div>
  ${hab.length ? `<p class="gris">Tes habituels</p><div class="puces">${hab.map(x => `<button type="button" data-a="habituel" data-texte="${h(x.texte)}" data-p="${x.proteines ?? ''}">${h(x.texte)}${x.proteines ? ` <small>${x.proteines} g</small>` : ''}</button>`).join('')}</div>` : ''}
  <label>Ce que tu as mangé<textarea name="texte" rows="2" maxlength="200" placeholder="Poulet, riz, haricots verts" required>${h(texte)}</textarea></label>
  <p class="gris">Ajout rapide, protéines approximatives</p><div class="puces">${ALIMENTS.map(([n, g], i) => `<button type="button" data-a="aliment" data-id="${i}" aria-pressed="false">${n} <small>${g} g</small></button>`).join('')}</div>
  <label>Protéines en grammes, si tu veux<input name="p" type="number" inputmode="numeric" min="0" max="300" step="1" value="${proteines ?? ''}"></label>
  <div class="rang fin"><button class="v pousse">Enregistrer</button>${id ? '<button type="button" data-a="suppr-repas">Supprimer</button>' : ''}<button type="button" data-a="fermer">Annuler</button></div></form>`; puces();
}
const champs = () => $('#feuille form').elements;
const puces = () => { const l = champs().texte.value.toLowerCase().split(',').map(x => x.trim()); document.querySelectorAll('#feuille [data-a=aliment]').forEach(b => b.setAttribute('aria-pressed', l.includes(ALIMENTS[b.dataset.id][0].toLowerCase()))); };
const garde = () => { const f = champs(); plat.texte = f.texte.value; plat.proteines = f.p.value === '' ? null : +f.p.value; };
let appui = false, enAttente = false, tire = null;
/** Redessiner sous le doigt ferait perdre l'appui : on attend qu'il soit relevé. */
const relache = () => setTimeout(() => { appui = false; if (enAttente && !tire) rendre(); }, 60);
addEventListener('pointerdown', () => { appui = true; }, true); addEventListener('pointerup', relache, true); addEventListener('pointercancel', relache, true);
function rendre(force) {
  if ((appui || tire) && !force) { enAttente = true; return; } enAttente = false;
  const m = mode(), v = vue === 'jour' && m === 'duo' ? 'droite' : vue, nuit = heureLocale(mtn()) >= '22:30' || heureLocale(mtn()) < '06:30' || (surDuo && Date.now() - touche > 3e5);
  document.body.className = `${m} v-${v} ${nuit ? 'nuit' : ''} ${etale() ? 'etale' : ''}`;
  if (m0 !== vue) { m0 = vue; $('#nav').innerHTML = VUES.map(([k, n], i) => `<button data-a="vue" data-id="${k}" class="${k === vue ? 'on' : ''}" ${k === vue ? 'aria-current="page"' : ''} style="--i:${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[k]}</svg>${n}</button>`).join(''); }
  mascotte(); const saisie = !force && document.activeElement?.closest('input,select'); // ne jamais effacer une saisie en cours
  if (!(saisie && $('#jour').contains(saisie))) dessineJour();
  if (V[v] && !(saisie && $('#vue').contains(saisie))) { const y = $('#vue').scrollTop; $('#vue').dataset.v = v; $('#vue').innerHTML = V[v](); $('#vue').scrollTop = y; }
  floute();
}
/** Regarder le brief suffit : 10 XP finances, une fois par jour. */
const va = v => { ouvre(null); document.documentElement.classList.remove('cache'); if (v === 'budget' && S.relit('budget', null) && avis()?.ton !== 'attente' && !E.jours[J]?.budget) agir({ type: 'budget' }, 'Brief lu.'); vue = v; S.note('vue', v); choisi = null; rendre(true); $('#vue').scrollTop = 0; };
function finSeance(c, extra) {
  const p = PROGRAMME[c.seance], ex = p.exercices.filter(x => !c.passes.includes(x.id)); let f = extra;
  if (!f) { const prevu = ex.length * 3, faites = ex.reduce((n, x) => n + Math.min(3, series(x.id).filter(a => a.sess === c.sess).length), 0);
    const record = ex.some(x => { const av = series(x.id).filter(a => a.sess !== c.sess).map(a => force1(a.charge, a.reps)), ap = series(x.id).filter(a => a.sess === c.sess).map(a => force1(a.charge, a.reps)); return av.length && ap.length && Math.max(...ap) > Math.max(...av); }); f = { faites, prevues: prevu, record }; }
  if (!f.prevues || f.faites / f.prevues < 0.5) return toast('Il faut au moins la moitié des séries pour valider.');
  S.note('encours', null); agir({ type: 'seance', seance: c.seance, sess: c.sess, ...f, jour: c.jour }, f.faites >= f.prevues ? 'Séance complète !' : 'Séance courte validée.'); va('jour');
}
const ACTES = {
  menu: () => ouvre(dessus ? null : 'menu'), fermer: () => ouvre(null),
  'noter-repas': d => { const x = d.id && A.find(a => a.id === d.id); plat = x ? { id: x.id, moment: x.moment, jour: x.jour, texte: x.texte, proteines: x.proteines ?? null } : { moment: d.moment ?? momentDe(heureLocale(mtn())), jour: J, texte: '', proteines: null }; dessineFeuille(); $('#feuille').scrollTop = 0; ouvre('feuille'); },
  plat: d => { garde(); if (d.moment) plat.moment = d.moment; else plat.jour = d.jour; dessineFeuille(); },
  habituel: d => { champs().texte.value = d.texte; champs().p.value = d.p; puces(); },
  aliment: d => { const [n, g] = ALIMENTS[d.id], f = champs(), [t, mis] = bascule(f.texte.value, n); f.texte.value = t; f.p.value = Math.max(0, +f.p.value + (mis ? g : -g)) || ''; puces(); },
  'suppr-repas': () => { S.ajouter({ type: 'annule', cible: plat.id, jour: J }, mtn()); ouvre(null); lireTout(); toast('Repas supprimé.'); rendre(true); },
  connecter: () => N.connecter(), synchro: () => synchro(), deconnecter: () => { if (confirm('Déconnecter cet appareil ? Tes données restent ici et dans OneDrive.')) { N.deconnecter(); rendre(true); } },
  bouteille: d => { if (d.id === 'efface') regle(BOUTEILLE); else if (d.id === 'valide') verrouille(); else if (doubleFinie(A, d.id, mtn())) toast('Déjà comptée.', bouteille(A).dernier.id); else boire(d.id === 'finie' ? { reste: 0 } : { neuve: true }); }, energie: d => { S.ajouter({ type: 'mesure', cle: 'energie', valeur: +d.id, jour: J }, mtn()); lireTout(); rendre(true); },
  info: d => { infoVue = infoVue === d.id ? null : d.id; rendre(true); }, courbe: d => { courbe = d.id; rendre(true); }, cal: d => { moisVu = d.id === 'mois' ? 0 : null; jourVu = J; choisi = null; rendre(true); }, mois: d => { moisVu = d.id === '0' ? 0 : moisVu + +d.id; rendre(true); }, 'voir-jour': d => { jourVu = d.id; rendre(true); },
  charges: d => { S.note('encours', { seance: d.id, jour: d.jour, sess: `${d.jour}-${d.id}-${Date.now().toString(36)}`, courte: false, passes: [] }); va('seance'); },
  montre: () => { S.note('montantsCaches', cache() ? null : true); rendre(true); }, 'ouvrir-budget': () => { const u = 'https://aminemeg.github.io/mon-budget/'; window.Pont ? Pont.ouvrir(u) : window.open(u, '_blank', 'noopener'); },
  vue: d => va(d.id), sem: d => { sem = d.id === '0' ? 0 : sem + +d.id; choisi = null; rendre(true); }, ferme: () => { choisi = null; rendre(true); },
  caresse: () => { fete = Date.now() + 3000; rendre(); const z = $('#masc'); z.classList.remove('saut'); void z.offsetWidth; z.classList.add('saut'); const l = Object.values(PHRASES).flat(); toast(E.stade === 'oeuf' ? PHRASES.oeuf[0] : l[1 + Math.floor(Math.random() * (l.length - 1))]); setTimeout(rendre, 3100); }, annuler: d => { S.ajouter({ type: 'annule', cible: d.id, jour: J }, mtn()); lireTout(); $('#toast').classList.remove('on'); rendre(true); },
  quete: d => { const q = quetesDuJour().find(x => x.ref === d.id); if (q.fait) return defaire(a => a.type === 'quete' && a.ref === d.id); agir({ type: 'quete', ref: d.id, domaine: q.domaine, principale: !!q.principale }, 'Quête validée.'); },
  'ouvrir-seance': d => { va('seance'); choisi = d.id; rendre(true); }, commencer: d => { S.note('encours', { seance: d.id, jour: J, sess: `${J}-${d.id}-${Date.now().toString(36)}`, courte: !!d.courte, passes: [] }); choisi = null; rendre(true); },
  douleur: d => { const c = S.relit('encours'); c.passes.push(d.id); S.note('encours', c); toast('Exercice passé, sans pénalité. Si la douleur dure, demande un avis médical.'); rendre(true); },
  terminer: () => finSeance(S.relit('encours')), abandon: () => { if (confirm('Quitter la séance ? Les séries notées sont gardées.')) { S.note('encours', null); va('jour'); } },
  edit: d => { choisi = d.ref ? { ref: d.ref } : { seance: d.seance }; rendre(true); $('#vue').scrollTop = 0; }, 'suppr-ev': () => { const ref = choisi.ref; choisi = null; agir({ type: 'evenement-suppr', ref }, 'Supprimé.', false); rendre(true); },
  joker: () => { const l = lundi(J), cible = jourSemaine(J) === 0 && !((E.semaines[ajoute(l, -7)] ?? 0) >= 4) && E.semaines[ajoute(l, -7)] !== undefined ? ajoute(l, -7) : l; agir({ type: 'joker', semaine: cible }, 'Joker posé.'); },
  pause: () => E.enPause ? defaire(a => a.type === 'pause' && a.au >= J, false) : agir({ type: 'pause', du: J, au: ajoute(J, 6) }, 'En pause pour 7 jours.'),
  repete: d => { const q = E.quetes.find(x => x.ref === d.id); agir({ type: 'modifier', ref: d.id, ...(q.jours ? { jours: null, le: J } : { jours: [0, 1, 2, 3, 4, 5, 6], le: null }) }, 'Quête modifiée.', false); },
  'suppr-q': d => agir({ type: 'supprimer', ref: d.id }, 'Quête supprimée.', false),
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.texteJournal()], { type: 'application/x-ndjson' })); a.download = `hub-${S.appareil}-${J}.jsonl`; a.click(); },
};
function defaire(test, jour = true) { const a = A.filter(x => test(x) && (!jour || x.jour === J)); for (const x of a) S.ajouter({ type: 'annule', cible: x.id, jour: J }, mtn()); fete = 0; lireTout(); toast('Annulé.'); rendre(true); }
const nouvelEv = e => { S.ajouter({ type: 'evenement', ref: 'e' + Date.now().toString(36), jour: J, ...e }, mtn()); lireTout(); };
const modifEv = (ref, e) => agir({ type: 'evenement-modif', ref, ...e }, 'Rendez-vous modifié.', false);
const bougeSeance = (seance, vers, heure) => agir({ type: 'deplacer', semaine: ajoute(lundi(J), sem * 7), seance, vers, heure }, 'Séance déplacée.', false);
const FORMES = {
  repas: () => { garde(); const { id, moment, jour, texte, proteines } = plat; if (!texte.trim()) return toast('Écris ce que tu as mangé.'), false; if (id) S.ajouter({ type: 'annule', cible: id, jour: J }, mtn()); ouvre(null); agir({ type: 'repas', moment, jour, texte: texte.trim(), ...(proteines ? { proteines } : {}) }, id ? 'Repas modifié.' : 'Repas noté.', !id); },
  quete: f => { const libres = E.quetes.filter(q => due(q, J) && !q.principale).length; if (libres >= 3) return toast('Trois quêtes secondaires au maximum. Termine ou supprime-en une.'); agir({ type: 'creer', ref: 'q' + Date.now().toString(36), titre: f.t.value.trim(), domaine: 'quotidien', le: J }, 'Quête ajoutée.', false); },
  mesure: (f, d) => { agir({ type: 'mesure', cle: d.cle, valeur: +f.v.value }, d.cle === 'sommeil' ? 'Sommeil noté.' : 'Protéines notées.', false); f.v.value = ''; },
  phrase: f => { const c = comprendre(f.t.value, J); if (!c) return toast('Je n’ai pas compris la date. Essaie « Dentiste jeudi 18h ».'), false; const { jour, ...r } = c; nouvelEv({ ...r, pour: jour }); toast(`${c.titre}, ${jolie(jour)}${c.heure ? ' à ' + c.heure : ''}`); },
  anniv: f => { nouvelEv({ titre: `Anniversaire de ${f.n.value.trim()}`, pour: f.j.value, annuel: true, heure: null }); toast('Anniversaire ajouté.'); },
  serie: (f, d) => { const c = S.relit('encours'); agir({ type: 'serie', exo: d.exo, n: +d.n, sess: c.sess, charge: +f.c.value, reps: +f.r.value, jour: c.jour }, 'Série notée.'); repos(); },
  natation: f => { const m = +f.d.value; const av = A.filter(a => a.type === 'seance' && a.seance === 'natation' && a.metres >= 2500).map(a => a.secondes / a.metres), v = f.m.value * 60 / m; finSeance(S.relit('encours'), { faites: Math.min(m, 2500), prevues: 2500, metres: m, secondes: Math.round(f.m.value * 60), record: m >= 2500 && av.length > 0 && v < Math.min(...av) }); },
  edit: f => { const x = choisi; choisi = null; x.seance ? bougeSeance(x.seance, f.jour.value, f.heure.value) : modifEv(x.ref, { pour: f.jour.value, heure: f.heure.value || null, titre: f.titre.value.trim() }); },
};

const repos = () => S.note('repos', Date.now() + 90000);
setInterval(() => { const e = $('#repos'); if (!e) return; const s = Math.ceil((S.relit('repos', 0) - Date.now()) / 1000); e.hidden = s < -20; e.textContent = s > 0 ? `Repos ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'C’est reparti'; }, 250);
/** Niveau de la bouteille : suit le doigt sans dépasser le niveau validé, arrondi à 5 cl. Voir `regle`. */
let verse = null;
const versNiveau = (e, z) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(z.getScreenCTM().inverse()); return Math.max(0, Math.min(bouteille(A).reste, Math.round((192 - p.y) / 5) * 5)); };
const montreNiveau = cl => { for (const id of ['niv', 'poi']) document.getElementById(id)?.setAttribute('transform', `translate(0 ${yEau(cl)})`); $('#reste').textContent = reste(cl); };
document.addEventListener('pointerdown', e => { const z = e.target.closest?.('#bout'); if (!z || e.button) return; z.setPointerCapture(e.pointerId); clearTimeout(minuteur); verse = { z, cl: versNiveau(e, z) }; montreNiveau(verse.cl); });
document.addEventListener('pointermove', e => { if (verse) { verse.cl = versNiveau(e, verse.z); montreNiveau(verse.cl); } });
document.addEventListener('pointerup', () => { if (!verse) return; const { cl } = verse; verse = null; regle(cl); });
document.addEventListener('pointercancel', () => { if (verse) { verse = null; regle(essai ?? BOUTEILLE); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) verrouille(); }); addEventListener('pagehide', verrouille);
document.addEventListener('keydown', e => { if (e.target.id !== 'bout') return; const p = { ArrowDown: -10, ArrowLeft: -10, ArrowUp: 10, ArrowRight: 10 }[e.key]; if (!p) return; e.preventDefault(); const a = bouteille(A).reste; regle(Math.max(0, Math.min(a, (essai ?? a) + p))); $('#bout')?.focus(); });
document.addEventListener('click', e => { touche = Date.now(); const b = e.target.closest('[data-a]'); if (b && b.tagName !== 'FORM') ACTES[b.dataset.a]?.(b.dataset); else if (!b && !dessus && !e.target.closest('.carte,.jr,form,#toast')) { const z = $('#masc').getBoundingClientRect(); if (e.clientX > z.left && e.clientX < z.right && e.clientY > z.top && e.clientY < z.bottom) ACTES.caresse(); } });
document.addEventListener('input', e => { if (e.target.name === 'texte' && e.target.closest('#feuille')) puces(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && dessus) { ouvre(null); $('#burger').focus(); } });
/** Le bouton du menu s'efface en descendant, pour ne rien recouvrir, et revient dès qu'on remonte. */
document.addEventListener('scroll', e => { const z = e.target; if (z.id !== 'jour' && z.id !== 'vue') return; const y = z.scrollTop, av = +z.dataset.y || 0; if (Math.abs(y - av) < 6 && y > 20) return; z.dataset.y = y; document.documentElement.classList.toggle('cache', y > 20 && y > av); }, true);
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (FORMES[f.dataset.f]?.(f.elements, f.dataset) !== false) { document.activeElement?.blur(); rendre(true); } });
document.addEventListener('change', e => { if (e.target.dataset.c === 'seance') { choisi = e.target.value; rendre(true); } });
document.addEventListener('dragstart', e => { const b = e.target.closest?.('.ev[draggable=true]'); if (b) { tire = { ...b.dataset }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); } });
const cible = e => tire && e.target.closest?.('.jr');
document.addEventListener('dragover', e => { const c = cible(e); document.querySelectorAll('.cible').forEach(x => x !== c && x.classList.remove('cible')); if (c) { e.preventDefault(); c.classList.add('cible'); } });
document.addEventListener('dragend', () => { tire = null; relache(); document.querySelectorAll('.cible').forEach(x => x.classList.remove('cible')); });
document.addEventListener('drop', e => { const c = cible(e); if (!c) return; e.preventDefault(); const x = tire; tire = null;
  if (x.seance) bougeSeance(x.seance, c.dataset.jour, seances(ajoute(lundi(J), sem * 7)).find(s => s.seance === x.seance).heure);
  else { const v = evenements().find(z => z.ref === x.ref); modifEv(x.ref, { titre: v.titre, heure: v.heure, pour: c.dataset.jour }); } rendre(true); });
addEventListener('storage', () => { lireTout(); rendre(); });
addEventListener('resize', () => rendre()); document.addEventListener('visibilitychange', () => { if (!document.hidden) { lireTout(); rendre(); } });
let minute = ''; setInterval(() => { const n = heureLocale(mtn()); if (n !== minute) { minute = n; lireTout(); rendre(); } }, 1000);
if (surDuo) setInterval(() => { const k = Math.floor(Date.now() / 6e4) % 4; $('#cadre').style.transform = `translate(${[0, 2, 2, 0][k]}px,${[0, 0, 2, 2][k]}px)`; }, 6e4); // anti-marquage OLED
/** App du Duo : programme les rappels des 7 prochains jours, même hors ligne. */
let derniersRappels = '';
function rappels() {
  if (!window.Pont) return; const l = [], met = (jour, heure, avant, titre, texte) => { const t = new Date(`${jour}T${heure}`).getTime() - avant * 6e4; if (t > Date.now()) l.push({ t, titre, texte }); };
  for (let i = 0; i < 8; i++) { const j = ajoute(J, i), s = seances(lundi(j)).find(x => x.jour === j);
    if (!E.enPause && s && s.etat !== 'faite') met(j, s.heure, 45, PROGRAMME[s.seance].nom, `Séance à ${s.heure}.`);
    if (N.relie()) met(j, '08:45', 0, 'Brief budget', 'Ton avis sur les dépenses d’hier.');
    if (!E.enPause) met(j, '20:30', 0, 'Bilan du soir', 'Quêtes et repas : deux minutes.');
    for (const e of evLe(j)) if (e.heure) met(j, e.heure, e.rappelMin ?? 30, e.titre, `À ${e.heure}.`);
    for (const [n, m] of [[0, 'Aujourd’hui.'], [1, 'Demain.'], [7, 'Dans une semaine.']]) for (const e of evLe(ajoute(j, n))) if (e.annuel) met(j, '09:00', 0, e.titre, m); }
  const json = JSON.stringify(l.sort((a, b) => a.t - b.t).slice(0, 60)); if (json !== derniersRappels) { derniersRappels = json; Pont.rappels(json); }
}
/** Résumé pour le widget de l'iPhone : séances à faire, rendez-vous, eau et budget du jour. */
function resume() {
  if (decal) return null; lireTout(); const js = Array.from({ length: 8 }, (_, i) => ajoute(J, i));
  return resumeWidget({ jour: J, heure: heureLocale(mtn()), eau: mesures(A, J).eau, budget: S.relit('budget', null), quetes: quetesDuJour(), stade: E.stade, rdv: js.flatMap(j => [...seances(lundi(j)).filter(s => s.jour === j && !['faite', 'ratee'].includes(s.etat)).map(s => ({ jour: j, heure: s.heure, titre: PROGRAMME[s.seance].nom, genre: 'seance' })), ...evLe(j).map(e => ({ ...e, jour: j, genre: 'perso' })), ...autres(j).map(e => ({ ...e, genre: e.travail ? 'travail' : 'perso' }))]) });
}
/** Synchro au lancement, 4 s après une action, au retour sur la page et toutes les 2 minutes. */
async function synchro() {
  if (S.estDemo || !N.relie()) return; const f = N.synchro({ actions: () => S.charger().actions, aujourdhui: jourLocal(new Date()), maintenant: Date.now(), seances: l => { lireTout(); return seances(l); }, resume });
  if (vue === 'reglages') rendre(); await f; const avant = E; lireTout(); feter(avant); rendre();
}
let bientot; S.surAjout(() => { clearTimeout(bientot); bientot = setTimeout(synchro, 4000); });
async function revenir(adresse) { if (await N.retour(adresse)) toast('Connecté à Microsoft.'); await synchro(); rendre(true); }
window.hubRetour = () => { const u = window.Pont?.retour(); if (u) revenir(u); };
addEventListener('online', synchro); setInterval(synchro, 12e4); document.addEventListener('visibilitychange', () => { if (!document.hidden) synchro(); });
lireTout(); rendre(true); promene(true); setTimeout(promene, 1500);
if (window.Pont) { hubRetour(); synchro(); } else if (P.has('state')) revenir(location.href); else synchro();
