// Immutable opt-in calendar; never rewrite a released profile's dates.
// Integration contract is in evidence-integration.md next to this module.
const freeze = value => {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
export const EVIDENCE_PROFILE = 'mediterranean-v1';
const LEGACY_EVIDENCE_PROFILE = 'legacy-v1';
export const EVIDENCE_PROFILES = Object.freeze([LEGACY_EVIDENCE_PROFILE, EVIDENCE_PROFILE]);

/** Absence means the released calendar, NOT the newest calendar. No migration. */
export function evidenceProfileOf(w) {
  const selected = w?.options?.evidenceProfile;
  const profile = selected === undefined ? LEGACY_EVIDENCE_PROFILE : selected;
  if (!EVIDENCE_PROFILES.includes(profile)) throw new Error('Unknown evidence profile');
  if (profile !== LEGACY_EVIDENCE_PROFILE && w?.options?.rules !== 'living') throw new Error('Evidence profile requires living rules');
  return profile;
}

export const CALENDAR_SOURCES = freeze({
  varro: {
    title: 'Varro, Res rusticae, Book 1', date: '37 BCE',
    url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Varro/de_Re_Rustica/1*.html',
    limitations: 'Late-Republican elite agronomic dialogue; third-century smallholders are inferred from it. Seasonal and regional variation is explicit.',
  },
  columella: {
    title: 'Columella, De re rustica, Book 2', date: 'First century CE',
    url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Columella/de_Re_Rustica/2*.html',
    limitations: 'Imperial prescriptive estate management, centuries later than these campaigns. Not direct evidence for local Republican crop dates.',
  },
  cato: {
    title: 'Cato, De agri cultura, 64–65', date: 'Second century BCE',
    url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Cato/De_Agricultura/C*.html',
    limitations: 'Prescriptive advice on picking and processing olives at ripeness; it does not supply the numerical harvest window used here.',
  },
});
const citation = (source, passage, paraphrase) => ({ source, passage, paraphrase });
const cereal = [citation('varro', '1.32, 1.34', 'Harvest belongs after the solstice; sowing begins after the autumnal equinox.'), citation('columella', '2.8–9; 2.20', 'Autumn sowing is preferred in temperate places; reap mature cereals and account for climate.')];
const crop = (label, sowing, harvest, harvestDay, citations) => ({
  label, sowing, harvest, harvestDay, citations, classification: 'seasonal-reconstruction',
  geography: 'Temperate Mediterranean lowlands; an Italian agronomic analogue for Sicily',
  limitations: 'Inclusive windows and the single output day are gameplay approximations. No altitude, cultivar, rainfall or intercalation model. Sowing windows are advisory; production remains one annual pulse.',
});
// Day 1 = March 1, twelve 30-day months. Harvest windows are inclusive.
export const MEDITERRANEAN_CALENDAR = freeze({
  id: EVIDENCE_PROFILE, version: 1, yearDays: 360,
  chronology: 'Idealised seasonal year, kept apart from the Republican civil calendar. Roman years did not uniformly begin in March throughout this period.',
  crops: {
    grain: crop('Winter wheat / bulk grain', [[211, 270]], [91, 150], 120, cereal),
    barley: crop('Autumn barley', [[211, 270]], [76, 120], 100, [citation('columella', '2.9', 'Barley has its own sowing treatment and is cut sooner than other wheat-like grains.'), ...cereal]),
    beans: crop('Field beans', [[241, 270], [331, 360]], [91, 135], 110, [citation('varro', '1.32, 1.34', 'Beans are pulled in the summer harvest period; sowing at the setting of the Pleiades is preferred.'), citation('columella', '2.10.8–9', 'Autumn sowing is preferred; a lower-yielding three-month variety may be sown in February. The February window is the alternative; autumn sowing is the principal crop.')]),
    millet: crop('Spring millet / panic', [[1, 60]], [151, 210], 180, [citation('columella', '2.9', 'Millet and panic are sown in spring, unlike the principal winter cereals. The later summer output window is a model inference from this passage.')]),
    grapes: crop('Grapes / vintage', [], [181, 240], 215, [citation('varro', '1.34.2', 'Vintage falls between the autumnal equinox and the setting of the Pleiades. The broader two-month game window allows regional variation.')]),
    olives: crop('Olives / oil crop', [], [241, 300], 275, [citation('cato', '64–65', 'Collect ripe olives promptly and process without delay. The late-autumn/winter window is a seasonal modelling choice; Cato gives no day.')]),
  },
});

/** The plant alone. A name may add in brackets the store that it goes into, which is of no interest in a field. */
export const cropName = definition => definition.name.replace(/ \([^)]*\)$/, '');

/** Explicit crop IDs only: names and commodity labels are not botanical IDs. */
export function cropCalendarOf(w, cropId) {
  if (evidenceProfileOf(w) !== EVIDENCE_PROFILE) return null;
  return Object.hasOwn(MEDITERRANEAN_CALENDAR.crops, cropId) ? MEDITERRANEAN_CALENDAR.crops[cropId] : null;
}

export function inCalendarWindow(day, window) {
  if (!Number.isSafeInteger(day) || day < 1 || day > 360) throw new Error('Calendar day must be 1–360');
  const [start, end] = window;
  return start <= end ? day >= start && day <= end : day >= start || day <= end;
}

/** Known IDs are overridden; unregistered mod crops retain their authored day. */
export function calendarHarvestDay(w, definition, cropId) {
  const profile = evidenceProfileOf(w);
  if (profile !== EVIDENCE_PROFILE) return null;
  const id = cropId ?? Object.entries(w.content?.crops ?? {}).find(([, value]) => value === definition)?.[0];
  return cropCalendarOf(w, id)?.harvestDay ?? definition.harvestDay;
}
