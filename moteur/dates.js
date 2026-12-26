// Jours au format AAAA-MM-JJ, calculés en UTC pour ignorer les changements d'heure.
const enUTC = j => { const [a, m, d] = j.split('-').map(Number); return Date.UTC(a, m - 1, d); };
export const ajoute = (jour, n) => new Date(enUTC(jour) + n * 864e5).toISOString().slice(0, 10);
export const ecart = (de, a) => Math.round((enUTC(a) - enUTC(de)) / 864e5);
/** 0 = lundi, 6 = dimanche */
export const jourSemaine = jour => (new Date(enUTC(jour)).getUTCDay() + 6) % 7;
export const lundi = jour => ajoute(jour, -jourSemaine(jour));
const deux = n => String(n).padStart(2, '0');
export const jourLocal = (d = new Date()) => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
export const heureLocale = (d = new Date()) => `${deux(d.getHours())}:${deux(d.getMinutes())}`;
