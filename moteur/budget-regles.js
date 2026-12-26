// Fichier généré par outils/regles-budget.mjs depuis « Mon budget ». Ne pas modifier à la main.
export function regles(data) {
let A = null;
const STOP = new Set("PRLV PRELEVEMENT PRELEVMT PRELEV SEPA EUROPEEN CB CARTE PAIEMENT PAIEM VIR VIREMENT VIRT INST INSTANTANE RECU EMIS SCT DE DU LA LE LES DES PAR POUR FACT FACTURE ACHAT ECH ECHEANCE AVIS FRAIS DEBIT DIFFERE NUMERO NUM NO EUR EUROS PENDING WERO MME MLLE MLE MR ENVOYE DEPUIS WL SQ LSP SUMUP".split(" "));
const round2 = n => Math.round(n*100)/100;
const daysIn = ym => { const [y,m] = ym.split("-").map(Number); return new Date(y, m, 0).getDate(); };
const eur = n => (n<0?"−":"") + Math.abs(n).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2}) + " €";
const median = a => { const s=[...a].sort((x,y)=>x-y); const m=Math.floor(s.length/2); return s.length%2?s[m]:(s[m-1]+s[m])/2; };
const kindTx = t => t.kind || kindOf(t.label);
const ENV_DEFS = [
  {id:"courses",   icon:"🛒", label:"Courses",                         unit:"jour",    perPerson:true, p:{serre:6,  normal:8,  confort:11},  hint:"supermarché, boulangerie, marché"},
  {id:"resto",     icon:"🍔", label:"Repas dehors, livraison",         unit:"semaine",                 p:{serre:10, normal:25, confort:50},  hint:"Uber Eats, fast-food, café, resto"},
  {id:"sorties",   icon:"🎉", label:"Sorties, loisirs",                unit:"mois",                    p:{serre:30, normal:80, confort:150}, hint:"ciné, bar, activités"},
  {id:"transport", icon:"⛽", label:"Transport (hors Navigo)",         unit:"mois",                    p:{serre:50, normal:90, confort:140}, hint:"essence, péage, VTC, train"},
  {id:"maison",    icon:"💊", label:"Santé, hygiène, maison",          unit:"mois",    perPerson:true, p:{serre:20, normal:30, confort:45},  hint:"pharmacie, produits ménagers, coiffeur"},
  {id:"shopping",  icon:"🛍️", label:"Shopping, jeux, achats en ligne", unit:"mois",                    p:{serre:20, normal:50, confort:120}, hint:"Amazon, Steam, vêtements, paiements en 4 fois"},
  {id:"famille",   icon:"🎁", label:"Famille, proches, cadeaux",       unit:"mois",                    p:{serre:0,  normal:50, confort:100}, hint:"virements et PayPal à des proches"},
  {id:"dettes",    icon:"📉", label:"Impayés, rattrapages de crédit",  unit:"mois",                    p:{serre:0,  normal:0,  confort:0},   hint:"Oney, Floa, impayés : à faire tomber à 0"},
  {id:"frais",     icon:"🏦", label:"Frais bancaires",                 unit:"mois",                    p:{serre:0,  normal:0,  confort:0},   hint:"rejets de prélèvement, agios : à faire tomber à 0"},
  {id:"imprevus",  icon:"🛟", label:"Imprévus",                        unit:"%",                       p:{serre:5,  normal:5,  confort:8},   hint:"marge sur les autres enveloppes"},
];
const ENV_BY_ID = Object.fromEntries(ENV_DEFS.map(e=>[e.id,e]));
const CAT_RULES = [
  ["frais",     /FRAIS|COMMISSION|REJET|AGIOS|COTISATION|INTERETS DEBIT|DEFAUT DE PROVISION/],
  ["dettes",    /ONEY|FLOA|COFIDIS|CETELEM|SOFINCO|YOUNITED|IMPAYE|RECOUVR|CONTENTIEUX/],
  ["fixe",      /NAVIGO|AMERICAN EXPRESS|GITHUB|MICROSOFT|NETFLIX|SPOTIFY|DISNEY|CRUNCHYROLL|SFR\b|BOUYGUES TELECOM|SOSH|FREE MOBILE|FREE TELECOM/],
  ["especes",   /RETRAIT|\bDAB\b|\bGAB\b|CASH/],
  ["resto",     /UBER ?EATS|DELIVEROO|JUST ?EAT|MC ?DO|MCDONALD|BURGER|\bKFC\b|\bQUICK\b|RESTAU|PIZZ|SUSHI|KEBAB|TACOS|\bCAFE\b|BRASSERIE|STARBUCKS|\bPIDE\b|FIVE GUYS|ROOFTOP|SUNDAY|BISTRO|SNACK|CREPERIE|TRISAPORI|BOUILLON|YAMATAKI|PALMIER/],
  ["courses",   /AUCHAN|INTERMARCHE|CARREFOUR|LECLERC|\bLIDL\b|\bALDI\b|MONOPRIX|FRANPRIX|CASINO|SUPER ?U\b|HYPER ?U\b|PICARD|GRAND FRAIS|NETTO|BOULANGERIE|BOUCHERIE|PRIMEUR|LEADER PRICE|\bCOOP\b|\bSPAR\b|\bG20\b|PROXI|EPICERIE|MARCHE\b|BIOCOOP|NATURALIA|\bCORA\b|\bMATCH\b|VAL PRIM/],
  ["transport", /TOTAL|ESSO|SHELL|\bBP\b|\bAVIA\b|STATION|RELAIS|AUTOROUTE|PEAGE|SANEF|SAPN|APRR|VINCI|\bUBER\b|\bUBR\b|\bBOLT\b|HEETCH|SNCF|\bRATP\b|PARKING|INDIGO|TRANSDEV|BLABLACAR|\bSAEMES\b|NEFTIS|AIR FRANCE|EASYJET|RYANAIR|TRANSAVIA|WASH|LAVAGE|AUTOMO|NORAUTO|SPEEDY|MIDAS|VOI|LIME|DOTT/],
  ["maison",    /PHARMA|\bPHIE\b|MEDECIN|\bDR\b|DOCTOLIB|LABO|DENTIST|OPTIC|OPTIQUE|AUDITION|SANTE|KINE|ACTION\b|IKEA|LEROY|CASTORAMA|BRICO|GIFI|HYGIENE|SEPHORA|NOCIBE|COIFF|BARBER|LAVERIE|BLANCHISS|STOKOMANI/],
  ["sorties",   /CINEMA|\bUGC\b|PATHE|GAUMONT|\bMK2\b|BOWLING|MUSEE|SPECTACLE|TICKET|BILLETTERIE|ESCAPE|KARAOKE|LASER|\bBAR\b|\bPUB\b|CLUB|FITNESS|BASIC FIT|\bPARK\b|PARC\b|PLAY IN/],
  ["shopping",  /AMAZON|STEAM|PLAYSTATION|NINTENDO|XBOX|ZALANDO|SHEIN|VINTED|ALIEXPRESS|TEMU|CDISCOUNT|PAIEMENT 4X|PAYPAL EUROPE|ADD TO BAL|APPLE\.COM|ITUNES|\bZARA\b|BERSHKA|H ?& ?M|PRIMARK|\bNIKE\b|JD SPORTS|FNAC|DARTY|BOULANGER\b|DECATHLON|MICROMANIA|KIABI|CELIO|JULES|DUTY FREE|\bDUTY\b/],
  ["famille",   /WERO|LYDIA|PAYLIB|LEETCHI|ON PARTICIPE|ENVOYE DEPUIS/],
];
const BANK_NAMES = {lbp:"La Banque Postale", n26:"N26"};
function keyOf(label){
  if(/ACHAT CB EN COURS|PAIEMENT EN COURS|OP[EÉ]RATION EN COURS/i.test(label)) return "CB EN COURS (pas encore détaillé)";
  let s = label.normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase();
  const cut = s.split(/\/|\b(?:ID EMETTEUR|ID|REF|MDT|RUM|NNE|LIB|MOTIF|DATE)\b\s*[:.]?/)[0];
  if(cut && cut.replace(/[^A-Z]/g,"").length>=3) s = cut;
  s = s.replace(/[^A-Z ]+/g," ");
  const words = s.split(/\s+/).filter(w=>w.length>1 && !STOP.has(w) && !/^X+$/.test(w));
  return words.slice(0,3).map(w=>w.slice(0,8)).join(" ") || label.toUpperCase().trim().slice(0,30);
}
function kindOf(label){
  const u = label.toUpperCase();
  if(/\bPRLV\b|PRELEVEMENT|PRÉLÈVEMENT|PRELEVMT|DIRECT DEBIT|ECHEANCE PRET|MENSUALITE/.test(u)) return "prlv";
  if(/\bVIR\b|VIREMENT|TRANSFER/.test(u)) return "vir";
  if(/\bCB\b|CARTE|ACHAT|PRESENTMENT|PAIEMENT/.test(u)) return "card";
  return "other";
}
function normWords(t){ return t.normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase().split(/[^A-Z]+/).filter(w=>w.length>1); }
function isOwnTransfer(t){
  const names = (data.settings?.ownNames || "").split(/[,;\n]/).map(n=>n.trim()).filter(Boolean);
  if(!names.length || kindTx(t)!=="vir") return false;
  const words = new Set(normWords(t.label));
  return names.some(n=>{ const toks = normWords(n); return toks.length>=2 && toks.every(w=>words.has(w)); });
}
function statusOf(k){ return data.keys[k]?.status || null; }
function prevMonth(ym){ if(!ym) return ""; const [y,m]=ym.split("-").map(Number); const d=new Date(y,m-2,1); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"); }
function analyze(){
  const tx = data.transactions;
  // virements entre ses propres comptes : débit sur un compte, crédit du même montant sur un autre, à 4 jours près
  const internal = new Set(), credits = tx.filter(t=>t.amount>0);
  for(const t of tx) if(isOwnTransfer(t)) internal.add(t.id);
  for(const d of tx){
    if(d.amount>=0) continue;
    if(internal.has(d.id)) continue;
    const c = credits.find(c=>!internal.has(c.id) && c.account!==d.account && Math.abs(c.amount + d.amount)<0.005 && Math.abs(new Date(c.date)-new Date(d.date))<=4*86400000);
    if(c){ internal.add(c.id); internal.add(d.id); }
  }
  const groups = {};
  for(const t of tx){
    if(internal.has(t.id)) continue;
    const k = keyOf(t.label);
    (groups[k] = groups[k] || {key:k, tx:[]}).tx.push(t);
  }
  // mois couverts
  const months = [...new Set(tx.map(t=>t.date.slice(0,7)))].sort();
  const lastMonth = months[months.length-1];
  const lastDay = tx.length ? +tx.reduce((a,t)=>t.date>a?t.date:a,"").slice(8,10) : 0;
  const recurring = [];
  const monthOf = t => t.date.slice(0,7);
  const push = (key, debits, kind) => {
    const ms = [...new Set(debits.map(monthOf))].sort();
    const last = debits[debits.length-1];
    const lastM = ms[ms.length-1];
    const monthsSpan = months.indexOf(lastM) - months.indexOf(ms[0]) + 1;
    recurring.push({
      key, label:last.label, account:last.account, kind, ids:debits.map(t=>t.id), days:debits.map(t=>+t.date.slice(8,10)),
      lastAmount: round2(-debits.filter(t=>monthOf(t)===lastM).reduce((x,t)=>x+t.amount,0)),
      median: median(debits.map(t=>-t.amount)), count:debits.length, months:ms, lastSeen:lastM,
      gone: lastM < prevMonth(lastMonth) || (lastM < lastMonth && lastDay >= Math.min(+last.date.slice(8,10)+2, 28)),
      regular: ms.length / monthsSpan
    });
  };
  const oncePerMonth = d => new Set(d.map(monthOf)).size === d.length;
  for(const g of Object.values(groups)){
    if(g.key.startsWith("CB EN COURS")) continue;
    const debits = g.tx.filter(t=>t.amount<0);
    if(debits.length<2) continue;
    const ms = [...new Set(debits.map(monthOf))];
    if(ms.length<2) continue;
    const kind = kindTx(debits[debits.length-1]);
    const amts = debits.map(t=>-t.amount), med = median(amts);
    if(kind==="card"){
      // achat carte : abonnement = même montant, une fois par mois au plus
      if(oncePerMonth(debits) && amts.every(a=>Math.abs(a-med) <= Math.max(0.5, med*0.03))){ push(g.key, debits, kind); continue; }
      // sinon, chercher des abonnements noyés chez le même marchand (ex. Apple : 14,99 € et 4,49 € tous les mois)
      const left = [...debits];
      for(const a0 of [...new Set(amts)].sort((x,y)=>y-x)){
        const sub = left.filter(t=>Math.abs(-t.amount-a0) <= Math.max(0.1, a0*0.02));
        if(sub.length>=3 && oncePerMonth(sub)){
          push(`${g.key} · ${eur(a0)}`, sub, kind);
          sub.forEach(t=>left.splice(left.indexOf(t),1));
        }
      }
      continue;
    }
    if(kind==="prlv"){
      if(debits.length > ms.length*2.5) continue;      // un même créancier peut prélever deux contrats
      push(g.key, debits, kind); continue;
    }
    if(debits.length > ms.length*1.5 + 0.5) continue;  // trop fréquent : courses, resto…
    const close = amts.filter(a=>Math.abs(a-med) <= Math.max(5, med*0.3)).length / amts.length;
    if(close < 0.8) continue;
    push(g.key, debits, kind);
  }
  recurring.sort((a,b)=>b.lastAmount-a.lastAmount);
  const fixedRec = recurring.filter(r=>statusOf(r.key)!=="variable");
  return {groups, months, recurring, internal, recurKeys:new Set(fixedRec.map(r=>r.key)), recurTx:new Set(fixedRec.flatMap(r=>r.ids))};
}
function monthlyStats(A){
  const out = {};
  for(const t of data.transactions){
    const m = t.date.slice(0,7);
    const o = out[m] = out[m] || {month:m, fixed:0, variable:0, income:0, ignored:0, minD:t.date, maxD:t.date};
    if(t.date<o.minD) o.minD=t.date; if(t.date>o.maxD) o.maxD=t.date;
    const k = keyOf(t.label);
    if(A.internal.has(t.id) || statusOf(k)==="ignore"){ o.ignored += t.amount; continue; }
    if(t.amount>0){ o.income += t.amount; continue; }
    if(A.recurTx.has(t.id)) o.fixed += -t.amount; else o.variable += -t.amount;
  }
  for(const o of Object.values(out)){
    const span = (new Date(o.maxD) - new Date(o.minD))/86400000 + 1;
    o.partial = span < 20;
  }
  return out;
}
function atMonth(o, field, month){
  if(!o) return undefined;
  let v = o[field];
  if(o.byMonth) for(const m of Object.keys(o.byMonth).sort()){ if(m > month) break; if(field in o.byMonth[m]) v = o.byMonth[m][field]; }
  return v;
}
function household(){ return Object.assign({people:2, level:"serre"}, data.settings.household || {}); }
function envPreset(id, level){
  const e = ENV_BY_ID[id], h = household();
  const v = e.p[level || h.level] ?? 0;
  return e.perPerson ? v * (+h.people || 1) : v;
}
function envTarget(id, month, level){
  if(level) return envPreset(id, level);
  const v = atMonth(data.env && data.env[id], "amount", month);
  return (v==null || v==="") ? envPreset(id) : +v;
}
function envPlan(month, level){
  const days = daysIn(month), out = {};
  let sum = 0;
  for(const e of ENV_DEFS){
    if(e.unit==="%") continue;
    const t = envTarget(e.id, month, level);
    const m = e.unit==="jour" ? t*days : e.unit==="semaine" ? t*days/7 : t;
    out[e.id] = round2(m); sum += m;
  }
  out.imprevus = round2(sum * envTarget("imprevus", month, level) / 100);
  out.total = round2(sum + out.imprevus);
  return out;
}
function catOf(t){
  const k = keyOf(t.label);
  const o = data.catMap && data.catMap[k];
  if(o) return o;
  const L = t.label.normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase();
  for(const [c,rx] of CAT_RULES) if(rx.test(L)) return c;
  if(kindTx(t)==="vir") return "famille";
  return "autres";
}
function isDailyTx(t){ return t.amount<0 && !A.internal.has(t.id) && !A.recurTx.has(t.id) && statusOf(keyOf(t.label))!=="ignore"; }
A = analyze();
return { A, S: monthlyStats(A), ENV_DEFS, BANK_NAMES, keyOf, catOf, isDailyTx, envPlan };
}
