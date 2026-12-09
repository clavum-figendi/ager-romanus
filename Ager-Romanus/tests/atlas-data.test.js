import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { FRONTIER_PLACES } from '../content/geography/frontier-places.js';
import { ATLAS_PLACES, COAST_DATA, ATLAS_SCENARIOS, ATLAS_NEIGHBOR_LINKS, OSTIA_CITY_MAP, visiblePlaces, atlasPlace, placeForWorld, cityTileToLonLat, projectLonLat } from '../src/atlas-data.js';
function points(coordinates){return typeof coordinates[0]==='number'?[coordinates]:coordinates.flatMap(points);}
function insideRing([x,y],ring){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,yi]=ring[i],[xj,yj]=ring[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;}return inside;}
function landAt(point){return COAST_DATA.world.land.features.some(f=>{const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;return polys.some(poly=>insideRing(point,poly[0])&&!poly.slice(1).some(h=>insideRing(point,h)));});}
test('53 stable named historical sites with explicit coordinates, period and sources',()=>{
 assert.equal(ATLAS_PLACES.length,53);assert.equal(new Set(ATLAS_PLACES.map(p=>p.id)).size,53);
 for(const p of ATLAS_PLACES){assert.match(p.sourceId,/^pleiades:\d+$/);assert.ok(p.lon>=-8&&p.lon<=37&&p.lat>=29&&p.lat<=46);assert.equal(p.coordinateSystem,'EPSG:4326');assert.ok(p.period.fromBCE>=p.period.toBCE);assert.match(p.sourceUrl,/^https:\/\/pleiades.stoa.org\/places\/\d+$/);assert.ok(p.nameSourceUrl&&p.modernName&&p.rights&&p.notes);}
 assert.equal(atlasPlace('capua').modernName,'Santa Maria Capua Vetere');assert.equal(atlasPlace('neapolis-africa').name,'Neapolis');
 assert.equal(ATLAS_PLACES.some(p=>/Valle del Sole|Constantinopolis|Col\. Augusta|Neptunia/.test(p.name)),false);
});
test('campaign period filters remove later foundation and names',()=>{
 assert.equal(visiblePlaces(240).length,45);assert.equal(visiblePlaces(218).length,48);
 assert.equal(visiblePlaces(240).some(p=>p.id==='qart-hadasht-iberia'),false);
 assert.equal(visiblePlaces(228).some(p=>p.id==='qart-hadasht-iberia'),true);
 assert.equal(visiblePlaces(242).some(p=>p.id==='falerii-novi'),false);
 assert.equal(visiblePlaces(241).some(p=>p.id==='falerii-novi'),true);
 assert.deepEqual(visiblePlaces(NaN),[]);assert.deepEqual(visiblePlaces(0),[]);assert.equal(visiblePlaces(190).length,49);
 assert.deepEqual(visiblePlaces(73).filter(p=>['carthago','korinthos'].includes(p.id)),[]);assert.ok(visiblePlaces(73).some(p=>p.id==='agyrium'));assert.deepEqual(visiblePlaces(29),[]);
});
test('new-world entity links are explicit and legacy worlds never silently relabel',()=>{
 assert.equal(placeForWorld({scenario:'colony'}),null);
 const w={geography:{atlasId:'ostia-castrum',placeId:'ostia'}};
 assert.equal(placeForWorld(w).name,'Ostia');assert.equal(placeForWorld(w,3).name,'Roma');
 assert.equal(placeForWorld(w,{kind:'neighbor',id:0}).name,'Laurentum');assert.equal(placeForWorld(w,99),null);
 assert.equal(placeForWorld('tibur').name,'Tibur');assert.equal(ATLAS_NEIGHBOR_LINKS.length,4);
 for(const s of Object.values(ATLAS_SCENARIOS)){assert.ok(visiblePlaces(s.startYearBCE).some(p=>p.id===s.placeId));assert.equal(s.cityMapId,OSTIA_CITY_MAP.id);}
});
test('offline land is closed GeoJSON, detailed real geography, lon-lat order and clipped bounds',()=>{
 let total=0;
 for(const layer of Object.values(COAST_DATA)){
  const [west,south,east,north]=layer.bounds;
  for(const collection of [layer.land,layer.rivers]){
   assert.equal(collection.type,'FeatureCollection');assert.ok(collection.features.length>0);
   for(const f of collection.features){
    const pts=points(f.geometry.coordinates);total+=pts.length;assert.ok(pts.length>=2);
    for(const [lon,lat] of pts){assert.ok(lon>=west-1e-6&&lon<=east+1e-6,`${f.id} longitude ${lon}`);assert.ok(lat>=south-1e-6&&lat<=north+1e-6,`${f.id} latitude ${lat}`);}
    if(f.geometry.type==='Polygon'||f.geometry.type==='MultiPolygon'){
     const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
     for(const polygon of polys)for(const ring of polygon){assert.ok(ring.length>=4);assert.deepEqual(ring[0],ring.at(-1));}
    }
   }
  }
 }
 assert.ok(total>3000,'not procedural blobs');
 assert.ok(landAt([12.4913,41.89]),'Roma lies on Italy');assert.ok(landAt([14.25,41.09]),'ancient Capua lies on Italy');
 assert.equal(landAt([10,39]),false,'Tyrrhenian water is not land');assert.equal(landAt([18,36]),false,'Ionian water is not land');
 const rivers=COAST_DATA.world.rivers.features;assert.deepEqual(rivers.map(r=>r.id),['tiber','anio']);assert.equal(rivers[1].properties.rights,'ODbL-1.0');assert.match(rivers[1].properties.sourceUrl,/2069637/);
});
test('city anchors preserve north-up river and castrum relationships without parcel claims',()=>{
 const center=cityTileToLonLat(32,32);assert.deepEqual(center,[OSTIA_CITY_MAP.center.lon,OSTIA_CITY_MAP.center.lat]);
 assert.ok(cityTileToLonLat(32,0)[1]>center[1]);assert.ok(cityTileToLonLat(64,32)[0]>center[0]);
 assert.equal(OSTIA_CITY_MAP.grid.width,64);assert.equal(OSTIA_CITY_MAP.grid.metersPerTile,20);
 assert.ok(OSTIA_CITY_MAP.anchors.find(a=>a.id==='tiberis').tile[1]<32);
 assert.ok(/private parcels/.test(OSTIA_CITY_MAP.provenance.scale));
 const p=projectLonLat(-8,46);assert.deepEqual(p,{x:0,y:0});
});
const evidenceUrl=new URL('./fixtures/immersion-atlas-evidence.json',import.meta.url);
test('all labels and coordinates reconcile with retained Pleiades retrieval evidence',()=>{
 const evidence=JSON.parse(readFileSync(evidenceUrl,'utf8')),frontier=FRONTIER_PLACES.map(p=>p.id);assert.equal(evidence.length,ATLAS_PLACES.length-frontier.length);
 for(const p of ATLAS_PLACES.filter(p=>!frontier.includes(p.id))){const e=evidence.find(e=>e.id===p.id);assert.ok(e);assert.ok(Math.abs(p.lon-e.coordinate[0])<1e-7);assert.ok(Math.abs(p.lat-e.coordinate[1])<1e-7);if(e.nameRecord){assert.ok(e.nameRecord.attestations.some(a=>a.timePeriod==='hellenistic-republican'));assert.equal(p.nameSourceUrl,e.nameRecord.uri);}else{assert.equal(p.name,'Qart Hadasht');assert.ok(e.description.includes('Qart Hadasht'));}}
});
