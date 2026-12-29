// A reading of the player's own parcels. Nothing on this itinerary advances
// the calendar or changes a household. The hour is a photographic override.
import { builtTiles, functioning } from './built.js';
import { getBuildings } from './content.js';
import { givenName, spokesman } from './residents.js';
import { townSupply } from './town-supply.js';
import { planNote } from './period-notes.js';
import { escapeHTML as e } from './view.js';

export function tourStops(w) {
  const definitions=getBuildings(w), supply=townSupply(w);
  const strict=w.options.information==='strict';
  const works=builtTiles(w).filter(functioning);
  const byRole=(...roles)=>works.find(t=>roles.includes(definitions[t.building.type]?.role));
  const centre=byRole('forum')??works[0];
  if (!centre) return [];
  const distance=t=>Math.abs(t.x-centre.x)+Math.abs(t.y-centre.y);
  works.sort((a,b)=>distance(a)-distance(b)||a.id-b.id);
  const stops=[];
  function stop(tile, title, text, note, phase, span, yaw, pitch=.56) {
    if (!tile) return;
    stops.push({id:tile.id, title, text, note, phase, span, yaw, pitch});
  }
  stop(centre,'The heart of town',planNote(w, false) ||
    'Streets gather here. Follow them out through the houses and into the fields.',
    'Landscape reconstruction',.088,14,.75,.77);
  stop(byRole('farm'),'Grain for the year',
    'Varro would set aside the best ears for seed at the threshing floor. Emptying a barn could cost the next harvest.'+
    (supply&&!strict?' Today '+supply.farms+' farm sites have a road to the forum.':''),
    'Varro · On Agriculture 1.52',.175,5.5,1.05);
  stop(byRole('well','cistern'),'Water by hand',
    'A courtyard could collect rainwater in a cistern. Water carried from a well cost a family time even when it cost no coin.'+
    (supply&&!strict?' Here '+supply.watered+' of '+supply.homes+(supply.drink?' homes have water.':' homes lie within carrying distance in the game.'):''),
    'Vitruvius · On Architecture 8.6.12–15',.27,4.4,.95,.67);
  stop(byRole('market','macellum'),'A place at the stalls',
    'The eight-day market cycle brought country people into town. In Rome the day could also be used to hear legal business.'+
    (supply&&!strict?' The town’s markets reach '+supply.served+' housing plots by street.':''),
    'Macrobius · Saturnalia 1.16.28–35',.39,5.2,-.66,.65);
  stop(byRole('granary'),'Keeping out the damp',
    'Varro recommends a high, airy store and attention to the winds. He also describes grain kept underground in dry, sealed pits.'+
    (supply&&!strict?' Your covered stores and sheds have room for '+supply.room+' grain.':''),
    'Varro · On Agriculture 1.57',.51,5.4,2.2);
  const witness=spokesman(w,{kind:'story'});
  const home=w.civic?.roll?.homes.find(h=>h.id===witness?.home);
  const plot=works.find(t=>t.id===home?.tile && definitions[t.building.type]?.role==='housing');
  if (plot) {
    const name=givenName(witness.name);
    stop(plot,'House '+home.id, name+' lives on this parcel.'+
      (witness.last?' The household remembers your ruling on “'+witness.last.title+'”. '+witness.last.answer+'.':
      ' A single roof on this plan can stand for several households. Their money and their stores of food are kept separately.'),
      'Household register · simulated residents',.64,4,.74,.65);
  }
  stop(byRole('temple','shrine'),'At the altar',
    'A temple housed the deity. Look for open ground outside, where an altar could stand in sight of the sacred image. The setting sun casts a long shadow across the precinct.',
    'Vitruvius · On Architecture 4.5 and 4.9',.738,5.6,.64,.5);
  stop(centre,'The first watch',
    'The Romans divided the night into four watches. A summer watch was shorter than a winter one. In daylight the twelve hours stretched and shrank with the season.',
    'Caesar · Gallic War 1.12 · Censorinus 23',.835,10,2.45,.62);
  return stops;
}

export function beginTour(w, renderer, box, start, exit, reduced) {
  const stops=tourStops(w);
  if (!stops.length) return;
  const three=!!renderer.orbitTo;
  let index=Math.max(0,stops.findIndex(s=>s.id===start)), animation;
  const saved=three?{target:renderer.target.clone(),span:renderer.span,yaw:renderer.yaw,pitch:renderer.pitch}:{...renderer.camera};
  const stopMotion=()=>cancelAnimationFrame(animation);
  const canvas=renderer.canvas;
  const inputs=['pointerdown','keydown','wheel'];
  inputs.forEach(type=>canvas.addEventListener(type,stopMotion));
  renderer.selectUnit?.(null);
  function frame(s) {
    stopMotion();
    const tile=w.map.tiles[s.id], x=tile.x+.5, z=tile.y+.5;
    const portrait=renderer.width<renderer.height;
    if (three) {
      renderer.span=s.span*(portrait?1.45:1);
      renderer.focusPoint(x,z,renderer.span);
      renderer.orbitTo(s.yaw,s.pitch);
      renderer.setHour(s.phase);
      if (portrait) { renderer.pan(0,-renderer.height*.13); renderer.updateCamera(); }
      // A slow arc around actual geometry. Any manual camera input takes over.
      if (!reduced) {
        const startTime=performance.now();
        const orbit=now=>{
          const progress=Math.min(1,(now-startTime)/9000);
          renderer.orbitTo(s.yaw+.32*progress*(2-progress),s.pitch);
          if (progress<1) animation=requestAnimationFrame(orbit);
        };
        animation=requestAnimationFrame(orbit);
      }
    } else {
      renderer.camera.zoom=Math.min(2.8,renderer.height/(36*s.span));
      renderer.focusPoint(x,z,s.span);
      if (portrait) renderer.camera.y-=renderer.height*.12;
    }
  }
  function visit(delta) {
    index=(index+delta+stops.length)%stops.length;
    const stop=stops[index];
    frame(stop);
    const hour=renderer.hourInfo?.()?.label;
    box.querySelector('article').innerHTML=`<small>Town tour · ${index+1} / ${stops.length}${hour?' · '+e(hour):''}</small>
      <h2>${e(stop.title)}</h2><p>${e(stop.text)}</p><cite>${e(stop.note)}</cite>`;
    box.querySelector('[data-next]').textContent=index===stops.length-1?'Start again':'Next stop →';
  }
  box.hidden=false;
  box.innerHTML='<article aria-live="polite"></article><nav><button data-prev>← Previous</button><button data-leave>End tour</button><button data-next></button></nav>';
  box.querySelector('[data-prev]').onclick=()=>visit(-1);
  box.querySelector('[data-next]').onclick=()=>visit(1);
  const leave=box.querySelector('[data-leave]');
  if (start!==undefined) leave.textContent='Back to the story';
  leave.onclick=exit;
  visit(0);
  box.querySelector('[data-next]').focus({preventScroll:true});
  return ()=>{
    stopMotion();
    inputs.forEach(type=>canvas.removeEventListener(type,stopMotion));
    box.replaceChildren(); box.hidden=true;
    if (three) {
      renderer.span=saved.span;
      renderer.target.copy(saved.target);
      renderer.orbitTo(saved.yaw,saved.pitch);
    } else { Object.assign(renderer.camera,saved); renderer.dirty=true; }
  };
}
