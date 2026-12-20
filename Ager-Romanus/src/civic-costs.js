import {builtTiles} from './built.js';
// The revision is part of the hashed options. Absence preserves released games.
// Rust reads this same table from core-data.json. Amounts are gameplay values.
export const FISCAL_REVISION = 'upkeep-v1';
export const CIVIC_COSTS = {
  residentsPerCoin: {easy:32,normal:16,hard:12},
  // Faction index, support lost, maximum emergency expense and what it pays for.
  defaults: [0,2,0,''],
  petitions: {
    festival:[2,7,0,''], omen:[2,5,0,''], sanctuary:[2,4,0,''],
    'ritual-dispute':[2,5,0,''], 'merchant-offer':[1,1,0,''],
    wolves:[1,4,40,'flock guards'], woodland:[1,4,45,'commons patrols'],
    crowding:[0,6,75,'temporary shelter'], debt:[0,8,90,'emergency relief'],
    harvest:[0,6,80,'grain cartage'], 'store-damage':[0,5,100,'urgent roof repairs'],
    threat:[0,7,90,'emergency patrols'], contingent:[1,6,0,''],
    tributum:[1,8,120,'late tribute'], requisition:[1,7,90,'urgent supplies'],
    frumentum:[1,7,90,'emergency transport'], colonists:[1,5,0,'']
  }
};
export function validateFiscalOptions(o) {
  if (Object.hasOwn(o,'fiscalRevision') &&
      (o.fiscalRevision !== FISCAL_REVISION || o.settlementRevision !== 'settlement-v6'))
    throw Error('Unknown or incompatible fiscal revision');
}
export function residentUpkeep(w) {
  return w.options.fiscalRevision ? Math.floor(w.population / CIVIC_COSTS.residentsPerCoin[w.options.difficulty ?? 'normal']) : 0;
}
export function expiryTerms(kind) {
  return CIVIC_COSTS.petitions[kind] ?? CIVIC_COSTS.defaults;
}

export function monthlyUpkeep(w) {
  const structures = builtTiles(w).filter(t => t.owner !== 'private' && t.building.progress === 100);
  const roads = w.map.tiles.filter(t => t.road).length;
  return 8 + structures.length * 3 + Math.floor(roads / 8) + residentUpkeep(w);
}

export function fiscalOutlook(w,rate=w.taxRate) {
  const upkeep = monthlyUpkeep(w);
  const assessed = w.cohorts.reduce((sum,c) => sum + Math.floor(c.count*rate/20),0);
  const emergency = w.decisions.reduce((sum,d) => sum + deadlineCost(w,d),0);
  return {upkeep,assessed,emergency};
}

export function budgetLine(w,rate=w.taxRate) {
  const {upkeep,assessed}=fiscalOutlook(w,rate);
  const gap = upkeep-assessed;
  const balance = gap>0 ? 'Even full collection leaves a gap of '+gap+' coins.' :
    'Households may pay less if short of money.';
  return 'At '+rate+'%, taxes can bring in up to '+assessed+' coins a month. '+balance;
}

export function deadlineCost(w,d) {
  if (d.kind==='levy' && w.levyDue>0) return 200;
  return w.options.fiscalRevision ? expiryTerms(d.kind)[2] : 0;
}
