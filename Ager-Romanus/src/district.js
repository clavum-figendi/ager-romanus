// New openings carry this scale in hashed content. Its absence selects the
// original economy, housing, petitions and voting rules for saves and replays.
export const districtSize = w => w.content?.scenarios?.[w.options?.scenario]?.initial?.districtHouse ?? 0;

// A full year's harvest or a smaller one backed by enough stored grain
// to make up the difference without touching the six-month safety margin.
export function harvestNeeded(w, stored) {
  if (!districtSize(w)) return w.population * 40;
  return Math.max(w.population * 18, w.population * 54 - stored);
}

// Casual work is scarce before reaping. The market premium still applies.
export function leanSeason(w) {
  const day = w.day % 360;
  return districtSize(w) && w.options.difficulty !== 'easy' && day >= 30 && day <= 120;
}

export function districtNote(w) {
  const scale = districtSize(w);
  if (!scale) return '';
  const sample = 'Your register starts with a sample of 480 residents. All population goals refer to this district.';
  if (w.geography?.placeId === 'carthage' && w.startYearBCE === 122)
    return sample + ' Rome destroyed Carthage in 146 BCE. The shelters among the ruins represent the new colony of Junonia.';
  return sample + ' Each housing parcel initially represents room for ' + scale + ' people.';
}
