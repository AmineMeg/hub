// Connexion Microsoft (OAuth avec PKCE, sans librairie). Sur le Duo, elle passe par le navigateur du téléphone.
import { synchroniser } from '../moteur/synchro.js';
import * as S from './stock.js';
const CLIENT = 'a5a4d5e5-a128-411e-a8ba-3acab07d0818', BASE = 'https://login.microsoftonline.com/consumers/oauth2/v2.0', GRAPH = 'https://graph.microsoft.com/v1.0';
const PORTEE = 'https://graph.microsoft.com/Files.ReadWrite https://graph.microsoft.com/Calendars.ReadWrite offline_access';
const pont = window.Pont, RETOUR = pont ? 'frhub://connexion' : location.origin + location.pathname;
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), hasard = n => b64(crypto.getRandomValues(new Uint8Array(n)));
export const etatNuage = { enCours: false, erreur: null };
export const relie = () => !!S.relit('jeton', null);
export async function connecter(silencieux = false) {
  const verif = hasard(48), state = hasard(16), defi = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verif))); S.note('pkce', { verif, state });
  const q = new URLSearchParams({ client_id: CLIENT, response_type: 'code', redirect_uri: RETOUR, response_mode: 'query', scope: PORTEE, state, code_challenge: defi, code_challenge_method: 'S256' }); if (silencieux) q.set('prompt', 'none');
  const u = `${BASE}/authorize?${q}`; pont ? pont.ouvrir(u) : location.assign(u);
}
export const deconnecter = () => { for (const k of ['jeton', 'agendas', 'agendaHub', 'derniere', 'budget', 'montre', 'montreVus', 'widget']) S.note(k, null); };
const attentes = new Map(); window.hubJeton = (n, statut, texte) => { attentes.get(n)?.({ ok: statut === 200, texte }); attentes.delete(n); };
async function demanderJeton(p) {
  const corps = new URLSearchParams({ client_id: CLIENT, scope: PORTEE, ...p }).toString();
  // Une app installée doit demander son jeton hors de la page : Microsoft le refuse sinon.
  const r = pont ? await new Promise(ok => { const n = hasard(6); attentes.set(n, ok); pont.jeton(n, corps); }) : await fetch(`${BASE}/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: corps }).then(async x => ({ ok: x.ok, texte: await x.text() }));
  let j; try { j = JSON.parse(r.texte); } catch { throw new Error('Pas de réseau.'); }
  if (!r.ok) throw Object.assign(new Error((j.error_description ?? j.error).split('\n')[0]), { expire: ['invalid_grant', 'interaction_required'].includes(j.error) });
  const t = { acces: j.access_token, suite: j.refresh_token ?? S.relit('jeton', {}).suite, fin: Date.now() + j.expires_in * 1000 }; S.note('jeton', t); return t.acces;
}
/** Retour de la page de connexion. Renvoie vrai si une connexion vient d'aboutir. */
export async function retour(adresse) {
  const q = new URL(adresse).searchParams, pk = S.relit('pkce', null); if (!pk || q.get('state') !== pk.state) return false; S.note('pkce', null);
  if (!pont) { const u = new URL(location.href); for (const k of ['code', 'state', 'error', 'error_description', 'session_state', 'client_info']) u.searchParams.delete(k); history.replaceState(null, '', u); }
  if (q.get('error')) { etatNuage.erreur = q.get('error') === 'access_denied' ? 'Autorisation refusée.' : 'Il faut te reconnecter.'; return false; }
  try { await demanderJeton({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: RETOUR, code_verifier: pk.verif }); etatNuage.erreur = null; return true; } catch (e) { etatNuage.erreur = e.message; return false; }
}
async function jeton() { const t = S.relit('jeton', null); return t.fin - 6e4 > Date.now() ? t.acces : demanderJeton({ grant_type: 'refresh_token', refresh_token: t.suite }); }
async function api(methode, chemin, corps) {
  const texte = typeof corps === 'string', u = chemin.startsWith('https://') ? chemin : GRAPH + chemin; if (!u.startsWith(GRAPH + '/')) throw new Error('Adresse inattendue.');
  const r = await fetch(u, { method: methode, headers: { Authorization: `Bearer ${await jeton()}`, ...(corps === undefined ? {} : { 'Content-Type': texte ? 'text/plain' : 'application/json' }) }, body: corps === undefined || texte ? corps : JSON.stringify(corps) });
  if (r.status === 404 && /\/Hub\/donnees:\/children/.test(u)) return { value: [] }; if (r.status === 404 && methode === 'DELETE') return null;
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(`Microsoft (${r.status}) : ${j.error?.message ?? 'erreur'}`); }
  return r.status === 204 ? null : r.json();
}
const telecharge = async f => { const r = await fetch(f['@microsoft.graph.downloadUrl']); if (!r.ok) throw new Error('Téléchargement impossible.'); return r.text(); };
const relais = async (r, chemin, corps) => { if (!/^https:\/\/[a-z0-9.-]+\.workers\.dev\/$/.test(r.url)) throw new Error('Relais inattendu.'); const x = await fetch(r.url + chemin, { headers: { Authorization: `Bearer ${r.code}` }, ...(corps && { method: 'POST', body: JSON.stringify(corps) }) }); if (!x.ok) throw new Error('Relais injoignable.'); return x.json(); };
/** Une seule synchro à la fois, même avec plusieurs onglets ouverts. */
export async function synchro(contexte) {
  if (!relie() || etatNuage.enCours || !navigator.onLine) return; etatNuage.enCours = true;
  try {
    const faire = async () => { const r = await synchroniser({ api, telecharge, relais, stock: S.pourSynchro, ...contexte }); S.note('derniere', Date.now()); etatNuage.erreur = r.disparus ? `${r.disparus} rendez-vous ont disparu d’Outlook d’un coup. Je les garde dans le hub.` : null; };
    await (navigator.locks ? navigator.locks.request('hub-synchro', { ifAvailable: true }, v => v && faire()) : faire());
  } catch (e) {
    etatNuage.erreur = e.expire ? 'Il faut te reconnecter.' : e.message;
    if (e.expire && !pont && !sessionStorage.getItem('hub-relance')) { sessionStorage.setItem('hub-relance', '1'); await connecter(true); } // renouvellement quotidien dans un navigateur
  } finally { etatNuage.enCours = false; }
}
