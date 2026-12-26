import { ajoute } from './dates.js';
/** Écart minimal retenu pour chaque mesure : évite de crier au loup quand les valeurs bougent à peine. */
const PLANCHER = { vfc: 5, repos: 2, souffle: .5, oxygene: 1, sommeil: .5, pas: 1000 };
const MIN = 5, FIABLE = 14, BESOIN = 8;
/** Ta normale : moyenne et écart des 28 jours d'avant. null sous 5 jours connus. */
export function norme(duJour, cle, jour) {
  const l = Array.from({ length: 28 }, (_, i) => duJour(ajoute(jour, -1 - i))[cle]).filter(v => v !== undefined); if (l.length < MIN) return null;
  const m = l.reduce((a, b) => a + b) / l.length, e = Math.max(PLANCHER[cle] ?? 1, Math.sqrt(l.reduce((s, v) => s + (v - m) ** 2, 0) / (l.length - 1))); return { m, e, bas: m - e, haut: m + e, n: l.length };
}
export const place = (v, n) => v < n.bas ? 'bas' : v > n.haut ? 'haut' : 'norme';
const borne = x => Math.round(Math.max(0, Math.min(100, x)));
/** Forme du jour sur 100 : VFC de nuit, sommeil, pouls au repos. null s'il manque la VFC, le pouls ou le sommeil : jamais de score inventé. */
export function forme(duJour, jour) {
  const w = duJour(jour), nv = norme(duJour, 'vfc', jour), nr = norme(duJour, 'repos', jour); if (!nv || !nr || w.vfc === undefined || w.repos === undefined || w.sommeil === undefined) return null;
  const parts = { vfc: borne(75 + 15 * (w.vfc - nv.m) / nv.e), sommeil: borne(100 * w.sommeil / BESOIN), repos: borne(75 - 15 * (w.repos - nr.m) / nr.e) };
  const score = Math.round(.4 * parts.vfc + .35 * parts.sommeil + .25 * parts.repos), n = Math.min(nv.n, nr.n); return { score, parts, jours: n, provisoire: n < FIABLE, ton: score >= 80 ? 'haut' : score >= 60 ? 'normal' : 'bas' };
}
