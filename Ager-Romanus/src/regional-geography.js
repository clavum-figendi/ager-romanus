import {REGIONAL_TERRAIN} from '../content/geography/regional-terrain.js';
import {REGIONAL_ROAD_CANDIDATES} from '../content/geography/regional-road-candidates.js';

export const REGIONAL_BOUNDS=Object.freeze([...REGIONAL_TERRAIN.bounds]);

// Campaign scope, NOT a claim that these roads were founded in240BCE. Earlier
// corridors are represented with the later recorded alignments, with provenance
// retained for optional details. Unknown Itiner-e date9999 is never permission
// to display its entire Imperial network, especially Portus and Neronian works.
const CORRIDORS=Object.freeze({
 'Rome-Ostia':{label:'Via Ostiensis',availableByBCE:240,source:'https://www.ancientportsantiques.com/wp-content/uploads/Documents/PLACES/ItalyWest/Portus/Ostia-Salomon2018.pdf'},
 'Rome-Nomentum':{label:'Via Nomentana',availableByBCE:240},
 'Rome-Tibur':{label:'Via Tiburtina',availableByBCE:240},
 'Rome-Praeneste':{label:'Via Praenestina',availableByBCE:240}
});
const VIAE_SOURCE='https://penelope.uchicago.edu/Thayer/E/Roman/Texts/secondary/SMIGRA*/Viae.html';

export function regionalRoads(yearBCE=240){
 if(!Number.isFinite(yearBCE)||yearBCE<=0)return [];
 return REGIONAL_ROAD_CANDIDATES.flatMap(road=>{
  const corridor=CORRIDORS[road.name];
  const dated=road.name==='Tarracinae-Rome'&&road.startYearCE<0&&yearBCE<=-road.startYearCE;
  if(!dated&&!(corridor&&yearBCE<=corridor.availableByBCE))return [];
  return [{...road,label:dated?'Via Appia':corridor.label,
   periodBasis:dated?'Itiner-e construction date312BCE':'Early corridor; later mapped alignment used as a reconstruction',
   periodSource:dated?'https://doi.org/10.5281/zenodo.17122148':corridor.source||VIAE_SOURCE}];
 });
}

// Modern measured relief; archaeological shoreline/land-cover interpretation is
// separate. Never use elevation/presentation values as authoritative game state.
export function terrainElevation(lon,lat,data=REGIONAL_TERRAIN){
 const [west,south,east,north]=data.bounds;
 if(!Number.isFinite(lon)||!Number.isFinite(lat)||lon<west||lon>east||lat<south||lat>north)return null;
 const x=(lon-west)/(east-west)*(data.width-1),y=(north-lat)/(north-south)*(data.height-1),ix=Math.floor(x),iy=Math.floor(y),jx=Math.min(ix+1,data.width-1),jy=Math.min(iy+1,data.height-1),fx=x-ix,fy=y-iy;
 const a=data.heights[iy*data.width+ix]*(1-fx)+data.heights[iy*data.width+jx]*fx,b=data.heights[jy*data.width+ix]*(1-fx)+data.heights[jy*data.width+jx]*fx;
 return a*(1-fy)+b*fy;
}
