// A comparative model for the imaginary sites. All names, exposed winds,
// seasonal chances and trades are inventions. Latitude is for the sun alone.
// A dry ridge inland can supply wool or tools even without a path to a quay.
import { CHARTERS, LAND_REVISION } from './founding.js';

export { LAND_REVISION };
const regions = {
  italy:  { name:'Italy', wet:[24,10,30,31], heat:2, latitude:41.8, wind:5 },
  spain:  { name:'Hither Spain', wet:[20,8,26,17], heat:2, latitude:40.7, wind:6 },
  sicily: { name:'Sicily', wet:[19,4,22,29], heat:3, latitude:37.5, wind:6 }
};
const sites = {
  ridge:    ['The ridge', [4,2,2,3], -1, 'On the high ground the nights are cold. A wet night can bring frost.'],
  vale:     ['The bend in the river', [3,3,4,2], 0, 'Showers are frequent here. Watch the river before you book a barge.'],
  headland: ['The headland', [0,-1,1,-1], 0, 'Rain is scarce in summer. The wind often blows in from the sea.'],
  plain:    ['The open plain', [-2,-1,-1,0], 0, 'The plain dries out in summer. Time the work in the fields to the rains.'],
  classic:  ['The low ground', [2,1,1,2], 0, 'In the low country the marshes fill again with the autumn rains.']
};
const trade = {
  italy: {
    ridge: ['tools','Stone eats iron. There is always a quarryman who needs a new edge on his pick.'],
    vale: ['wine','The growers bring their wine down to the landing in bulk. It travels farther by water.'],
    headland: ['fish','The fishing boats put in below the point. Their catches have to be sold or salted the same day.'],
    plain: ['cloth','The women who work the looms buy fleece straight from the flocks on the plain.'],
    classic: ['tiles','The clay beds at the edge of the marsh supply the tile kilns.']
  },
  spain: {
    ridge: ['tools','Axes go to the camp. The mine buys picks and wedges from the same smiths.'],
    vale: ['amphorae','Boatmen break jars at every landing. A potter close to the camp has a ready market.'],
    headland: ['salt','Fishing crews need salt to keep their catch on the journey to the garrison.'],
    plain: ['cloth','When the army moves, the dealers buy up the weavers’ stock of cloaks.'],
    classic: ['wine','The muleteers sell the wine they bring to the post by the jar.']
  },
  sicily: {
    ridge: ['cloth','The shepherds have a short walk from the upland pastures to the looms in town.'],
    vale: ['tiles','There is good clay on the riverbank. The tile makers fire it just outside the town.'],
    headland: ['amphorae','Wine and oil leave the island in jars. The shipmasters buy them here at the quay.'],
    plain: ['oil','Olive growers share the press. The oil dealers are waiting when the first fruit comes in.'],
    classic: ['tools','A sickle that breaks in the middle of harvest is worth a journey to the smith.']
  }
};

// Precompute once. Fields, boats, menus and pictures all consult this table.
const profiles = {};
for (const [land, base] of Object.entries(regions)) {
  profiles[land] = {};
  for (const [site, [label, rain, delta, detail]] of Object.entries(sites)) {
    const region = label + ' · ' + base.name;
    const [good, prose] = trade[land][site];
    const climate = {
      region, wet:base.wet.map((p,i) => p + rain[i]), heat:base.heat + delta,
      wind:site === 'headland' ? 2 : base.wind, land:detail
    };
    profiles[land][site] = { district:[good,region,prose], climate, latitude:base.latitude };
  }
}
export const surveyEconomy = (charter, site) => profiles[CHARTERS[charter]?.land]?.[site];

// The marker travels with a save and the initial replay options. An old fair
// order specifies only a slot, so an older town must keep its old table.
export function localSurvey(w) {
  const f = w?.options?.founding;
  if (f?.local !== LAND_REVISION) return;
  const atlas = w.geography?.atlasId;
  return surveyEconomy(f.charter, atlas?.startsWith('survey-') ? atlas.slice(7) : 'classic');
}
