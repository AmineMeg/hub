const min = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
/** Humeur de la mascotte, de la plus à la moins prioritaire. */
export function humeur(c) {
  const m = min(c.heure);
  if (c.fete) return 'fete';
  if (m >= min('22:30') || m < min('06:30')) return 'dort';
  if (c.seance && !c.seance.faite && m >= min(c.seance.heure) - 45 && m < min(c.seance.heure) + 120) return 'pret';
  if (!c.enPause && c.sansAction >= 3) return 'inquiet';
  if (c.retard && !c.enPause && !c.repos && !c.agiAujourdhui) return 'enerve';
  if (!c.agiAujourdhui && m < min('12:00')) return 'fatigue';
  if (c.evenementDans !== null && c.evenementDans <= 3) return 'curieux';
  return 'tranquille';
}
