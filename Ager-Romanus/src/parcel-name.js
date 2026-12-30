// What a parcel is called and which sign it has: the same under the pointer, in the inspector, in the land register and in
// every list. A work has one name, the one in the catalogue, in the tray as in the reports.
import { getBuildings } from './content.js';
import { workIcon } from './icons.js';
import { groundTitle, houseTitle } from './settlement-ui.js';

const GROUND = Object.freeze({ field: ['Cultivated land', 'farm'], forest: ['Woodland', 'forester'], hill: ['Rocky hillside', 'quarry'], water: ['Water', 'water'] });
/** Whose ground a parcel is, in words. */
export const OWNERS = Object.freeze({ public: 'Public land', private: 'Private holding', sacred: 'Sacred ground' });
/** The name of a work by its key in the catalogue. */
export const workName = (w, key) => getBuildings(w)[key]?.name ?? key;
export const parcelName = (w, t) => t.building ? houseTitle(w, t) || workName(w, t.building.type) : t.road ? workName(w, 'road') : groundTitle(w, t) ?? GROUND[t.terrain]?.[0] ?? 'Open ground';
export const parcelIcon = (w, t) => t.building ? workIcon(t.building.type, getBuildings(w)[t.building.type]) : t.road ? 'road' : GROUND[t.terrain]?.[1] ?? 'landscape';
