// Visits borrow the local street camera. A second, temporary renderer shows
// a surveyed destination without replacing the live campaign or its saves.
import { openLayer } from './stage/layer.js';
import { StageSound } from './stage/stage-sound.js';
import { getBuildings, validateCommand } from './sim.js';
import { escapeHTML as e } from './view.js';
import { villageOrders } from './realm-ui.js';
import { standingWord } from './border-villages.js';
import { dealings } from './border-trade-ui.js';
import { ACTS, actWords, arrived, kindOf, cargoPrice } from './visit.js';
import { showChallenge } from './board-ui.js';
import { boardIssue, HOST } from './board-games.js';
import { destinationWorld } from './visit-destination.js';
import { visitRoad, countryLane, joinLane } from './visit-road.js';
import { EYE } from './scene-walk.js';

// What a journey is called under the name of the place, and where its road ends. Whole messages: each language has its own words for them.
const WAYS = {sea:['landing','To the landing'],river:['river landing','To the river landing'],road:['road','To the outskirts']};
const button = (id, label, attrs = '') => `<button type="button" data-stop="${id}" ${attrs}>${e(label)}</button>`;
const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const near = (eye,point) => point && dist(eye,point) <= 1.5;
const WALKS = {curia:'Walk to the council',temple:'Walk to the sanctuary',quay:'Walk to the landing',forum:'Walk to the square',market:'Walk to the market',granary:'Walk to the storehouse'};

// The approach to a public building can be on any side of the street.
// When a town has no separate council house its council meets in the square.
export function visitStops(world, ground, types) {
  const tiles = world.map.tiles, forum = tiles.find(t=>t.building?.type==='forum');
  const stops = new Map();
  for (const type of new Set([...types,'forum'])) {
    const matches = type==='quay' ? ['landing','harbor','shipyard'] : [type];
    const score = t => Math.hypot(t.x-forum.x,t.y-forum.y);
    const buildings = tiles.filter(t=>matches.includes(t.building?.type)).sort((a,b)=>score(a)-score(b));
    const site = buildings[0] ?? forum;
    if (!site) continue;
    const neighbours = [-world.map.width,1,world.map.width,-1].map(n=>tiles[site.id+n]).filter(t=>t?.road);
    let best = null;
    for (const t of [...neighbours,site]) {
      const spot = ground.nearest(t.x+.5,t.y+.5);
      if (!spot) continue;
      const [x,z] = spot;
      best = {x,z, heading:Math.atan2(site.x+.5-x,site.y+.5-z), walk:WALKS[site===forum?'forum':type]};
      break;
    }
    if (best) stops.set(type,best);
  }
  return stops;
}

// Look towards the real object from the lane. A destination stays on the
// street even if another building or a pair of speakers occupies the front.
export const landmarks = {
  loom:['At the loom','Clay weights hold the hanging threads taut as the weaver works across them.'],
  pots:['The potter’s stall','The vessels stand together under cover, within easy reach of the lane.'],
  camp:['The spears','The shafts lean against a crossbar near the tents.'],
  flock:['Cloth on the rack','A row of pale lengths hangs from the timber crossbar.'],
  kiln:['The hearth','The low clay dome holds the heat of a fire long after the embers fade.'],
  grain:['The grain store','A timber floor stands clear of the damp earth. Look for the flat stones on the posts.'],
  tent:['Under canvas','Sloping sides and light poles let the party carry its shelter away.'],
  shelter:['The thatched shelter','Look along the ridge and down to the edges where the covering meets the ground.'],
  keel:['The curved roof','The arch of the roof gives this dwelling the shape of an overturned boat.'],
  round:['A circular house','The stones form a continuous curve beneath the spreading eaves.'],
  hall:['The gable','The roof is carried on a timber frame. Follow the posts from the sill to the eaves.'],
  block:['A house on the lane','The stone base keeps the earthen wall above the wet ground.'],
  stone:['The stone footing','The lower courses follow the slope beneath the doorway.'],
  timber:['The timber house','The posts divide the wall into panels beneath the roof.'],
  porch:['The shaded entrance','The projecting roof shelters work at the threshold.'],
  pier:['The masonry piers','Look for stone uprights among the smaller pieces of the wall.'],
  tile:['The tile roof','Rows of fired clay carry the rain away from the walls.']
};
export function villageViews(seat,ground) {
  const craft=seat.tradition.craft;
  const kinds=[craft==='potter'?'pots':craft,seat.tradition.homes[0],'kiln',
    craft==='camp'?'shelter':'grain'];
  const views=[];
  for (const kind of kinds) {
    const lot=seat.lots.find(o=>o.kind===kind && o.need<seat.count);
    if(!lot)continue;
    const distance=lot.d+(kind==='kiln'?.44:lot.w<.17?.54:.77);
    const point=ground.nearest(lot.x+distance*lot.s,lot.z+distance*lot.c);
    if(!point)continue;
    const [x,z]=point,heading=Math.atan2(lot.x-x,lot.z-z);
    const pitch=Math.atan2(lot.y+Math.min(.23,lot.w*.76)-seat.ground(x,z)-EYE,Math.hypot(lot.x-x,lot.z-z));
    const [title,text]=landmarks[kind];
    views.push({x,z,heading,pitch,title,text});
  }
  return views;
}

function business(w, seat) {
  if (seat) return villageOrders(w,seat.id).map(({a,c,v,label,help})=>({
    key:a,command:c,label,help,why:v.ok?'':v.message || v.code
  }));
  const visit=arrived(w);
  if (!visit) return [];
  const kind=kindOf(visit.to);
  const list=Object.entries(ACTS).filter(([,a])=>a.in===kind).map(([key,a])=>{
    const command={type:'visit.act',act:key}, v=validateCommand(w,command), words=actWords(w,key);
    const coins=key==='cargo'?cargoPrice(w,visit.to):a.coins;
    return {key, command, at:a.at, label:words.name+(coins?' · '+coins+' coins':''), help:words.text, why:v.ok?'':v.message||v.code};
  });
  list.push({key:'board',at:kind==='port'?'market':'forum',label:'Play a game with your host',why:boardIssue(w,HOST) || ''});
  return list;
}

export async function visitStreet(w, {host, settings, issue, sound, onDone}, {people, target = null, inbound = false} = {}) {
  const village = Number.isInteger(people);
  const seat = village ? host?.villages?.seats.find(s=>s.id===people && s.active) : null;
  if (village && (!seat || w.peers?.visit)) return false;
  if (!village && (!target || !w.peers?.visit || target.to!==w.peers.visit.to || inbound!==!!arrived(w))) return false;
  if (!host?.enterWalk || host.destroyed || host.contextLost) return false;
  const name = village ? seat.def.name : target.name;
  const layer = openLayer('on-visit',name), { ui,held }=layer;
  const noise=new StageSound(sound,'world'), previous=host.view(), activity={paused:host.paused,speed:host.speed};
  const local = !inbound;
  let timer=0, scene=local?host:null, ended=false, seated=false, drawer=false, message='', road=null, stops=new Map(), focus=null;
  const end=(notify=true)=>{
    if(ended)return;
    ended=true;
    noise.close();
    if (local) {
      if(host.walk)host.leaveWalk();
      host.setActivity(activity);host.setView(previous);
    } else { scene?.destroy({loseContext:true,previews:false}); delete window.__AGER_VISIT__; }
    clearTimeout(timer);layer.close();if(notify)onDone?.();
  };
  layer.onKey('escape',()=>{
    if(seated)document.querySelector('dialog.stage-plan.challenge[open]')?.close();
    else if(drawer)show(false);
    else end();
  });
  ui.innerHTML=`<p class="stage-wait">${e(name)}<small>Finding the approach…</small>${button('leave','Cancel')}</p>`;
  layer.listen(ui,'click',ev=>{if(ev.target.closest('[data-stop="leave"]'))end()});
  try {
    if(local) {
      layer.root.classList.add('live');
    } else {
      // Let the loading card paint. Leaving while the renderer prepares
      // must not make an abandoned view take the keyboard or the calendar.
      await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
      const {Renderer}=await import('./scene-renderer.js');
      if (ended) return true;
      const view=destinationWorld(w,target);
      if (!view) { end(false); return false; }
      // As rich as the town at home: `host.quality` knows only whether it is the light one.
      scene=new Renderer(layer.canvas,{quality:settings.graphicsQuality||'auto',level:settings.graphicsLevel});
      if (!scene.enterWalk) { end(false); return false; }
      scene.setReducedMotion(!!settings.reducedMotion);
      // The traveller arrives at the hour that it is at home, sees as brightly as he does there and looks about in the same way.
      const hour=host.lightPhase();
      if(hour!==null)scene.setHour(hour);
      scene.setBrightness(host.brightness);scene.lookSense=host.lookSense;
      window.__AGER_VISIT__=scene;
      // Load the destination landform as well as the common models.
      // Use the same staged builder and geometry as an actual opening.
      const definitions=getBuildings(view);
      await scene.stage(view,definitions);
      if (ended) return true;
      scene.setDefinitions(definitions);
      scene.setWorld(view);
      await scene.artReady;
      if (ended) return true;
    }
    if (!scene.enterWalk(seat ? {...seat.entry,village:seat} : null)) { end(false);return false; }
    scene.setActivity({paused:false,speed:1});
    if (!seat) {
      road=visitRoad(scene.world,target,{inbound,ground:scene.walker.ground,definitions:scene.definitions});
      const lane=countryLane(road,scene.country?.roads,scene.land,inbound);
      if(lane)road=joinLane(road,lane,scene.walker.useLane(lane),inbound);
      if (road) scene.walkPose(road.spawn);
      if(inbound) {
        stops=visitStops(scene.world,scene.walker.ground,business(w).map(a=>a.at));
        // Keep the loading card and its exit until the first *street* frame.
        // An art download can finish long before the GPU links the shaders.
        const before=scene.frames;
        scene.setVisible(true);
        await scene.compiling;
        while(!ended && !scene.contextLost && scene.frames===before) {
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
        if(ended)return true;
        if(scene.contextLost){end(false);return false;}
      }
    }
  } catch (err) {
    if(ended)return true;
    console.warn('Visit unavailable',err);
    end(false);return false;
  }
  const walk=scene.walker;
  const views=seat?villageViews(seat,walk.ground):[];
  let nextView=0;
  const at=()=>walk.info();
  const alignHeight=raised=>{
    const key=control('height');
    if(key.getAttribute('aria-pressed')===String(raised))return;
    key.setAttribute('aria-pressed',String(raised));
    key.textContent=raised?'Street level':'Look out';
  };
  const move=(spot)=>{
    scene.selectUnit(null);
    walk.stopGuide();
    scene.walkPose({pitch:0,height:EYE,...spot});
    alignHeight(false);
  };
  const [way,toEnd] = seat ? [] : WAYS[target.mode] ?? WAYS.road;
  const head = seat ? seat.def.party ? 'Border camp' : 'Border village' : (inbound ? 'Arrival · ' : 'Departure · ')+way;
  const sub = () => seat ? standingWord(seat.def,seat.p) : target.year+' BCE';
  const top = seat || inbound || !target.origin ? name : target.origin.name+' → '+name;
  ui.innerHTML=`<header class="way-title"><small>${e(head)}</small><h2>${e(top)}</h2><p></p></header>
    <div class="way-exit">${inbound?button('home','Set out for home'):''}${button('leave',seat?'Back to the town':inbound?'To your lodging':'Continue journey')}</div>
    <div class="way-message" role="status" hidden></div>
    <section class="way-talk" aria-label="Local business" hidden></section>
    <div class="way-pad" aria-label="Walk"><button type="button" aria-label="Turn left">↶</button><button type="button" aria-label="Walk forward">↑</button><button type="button" aria-label="Turn right">↷</button><button type="button" aria-label="Walk back">↓</button></div>
    <div class="way-buttons">${seat?button('entry','Meeting place')+(views.length?button('tour','Explore'):''):''}
    ${road?button('guide','Follow road')+button('arrive',inbound?'To the square':toEnd):''}
    ${seat||inbound?button('talk',seat?'Meet the people':'Business here','aria-expanded="false"'):''}
    ${button('height','Look out','aria-pressed="false"')}</div>
    <p class="way-hint">Arrow keys or WASD to walk · Drag to look · Tap the ground to move</p>`;
  const $=s=>ui.querySelector(s), control=id=>$('[data-stop="'+id+'"]'), talk=$('.way-talk'), toast=$('.way-message');
  const say = text => {
    clearTimeout(timer);toast.textContent=text;toast.hidden=!text;
    timer=setTimeout(()=>toast.hidden=true,5500);
  };
  const show = (open=drawer) => {
    drawer=open; talk.hidden=!open;
    $('.way-title p').textContent=sub();
    control('talk')?.setAttribute('aria-expanded',String(open));
    if (!open) return;
    // Looking through offers stops a pending ground tap or a followed actor.
    scene.selectUnit(null);
    const {x,z}=at();
    scene.walkPose({x,z});
    $('.way-hint')?.remove();
    const list=business(w,seat).sort((a,b)=>Number(!!a.why)-Number(!!b.why)), eye=at();
    const line=seat?dealings(w,seat.p):'';
    talk.innerHTML=`<header><strong>${e(name)}</strong>${button('hide','Close')}</header>
    ${message?`<p role="status">${e(message)}</p>`:''}
    ${seat?`<p>Speak here in person. Orders take effect now.</p>${line}`:'<p>Visit the place where each matter is heard.</p>'}
    ${list.map(a=>{
      const point=stops.get(a.at), travel=point&&!near(eye,point);
      return `<div class="way-act">${button('order-'+a.key,a.label,a.why||travel?'disabled':'')}
        <p>${e(a.why||a.help||'')}</p>
        ${travel?button('find-'+a.key,point.walk)+button('skip-'+a.key,'Go straight there'):''}</div>`;
    }).join('')}`;
  };
  const keys={left:'turn-left',right:'turn-right',up:'forward',down:'back'};
  [...ui.querySelectorAll('.way-pad button')].forEach((b,i)=>layer.hold(b,['left','up','right','down'][i]));
  const down=new Set();
  const syncKeys=()=>{
    for (const [key,move] of Object.entries(keys)) {
      const pressed=held.has(key)&&!seated;
      if (pressed!==down.has(key)) {
        scene.walkKey(move,pressed);
        if(pressed){ down.add(key); show(false);focus=null; }
        else down.delete(key);
      }
    }
  };
  function face(point){
    scene.walkPose({heading:point.heading,pitch:point.pitch??0});
    if(point.text) say(point.title+' · '+point.text);
    else show(true);
  }
  function guide(){
    show(false);focus=null;
    move(road.spawn);walk.follow(road.points.slice(1));walk.hurry(true);
  }
  layer.listen(ui,'click',ev=>{
    const id=ev.target.closest('button')?.dataset.stop;
    if(!id||ended||seated||id==='leave')return;
    if(id==='height'){
      walk.stopGuide();focus=null;
      const up=!at().raised;
      scene.walkPose({height:up?2.55:EYE,pitch:up?-.47:0});
      alignHeight(up);
    } else if (id==='entry') {show(false);focus=null;move(seat.entry);}
    else if(id==='tour'){
      show(false);$('.way-hint')?.remove();say('');
      const point=views[nextView];
      nextView=(nextView+1)%views.length;
      focus=null;
      scene.selectUnit(null);
      if(settings.reducedMotion||!walk.routeTo(point.x,point.z,true)){
        move(point);face(point);
      } else {
        focus=point;
        alignHeight(false);
      }
    }
    else if (id==='guide') {if(walk.guided){walk.stopGuide();focus=null;}else guide();}
    else if (id==='arrive') {show(false);focus=null;move(stops.get('forum')??road.end);}
    else if (id==='talk') {walk.stopGuide();focus=null;show(!drawer);}
    else if (id==='hide') {show(false);control('talk').focus();}
    else if (id==='home') {const result=issue({type:'visit.home'});if(result.ok)end();else say(result.message);}
    else {
      const [verb,...parts]=id.split('-');
      const a=business(w,seat).find(a=>a.key===parts.join('-'));
      if(!a)return;
      const point=stops.get(a.at);
      if(verb==='find'&&point){
        scene.selectUnit(null);
        show(false);focus=point;
        if(!walk.routeTo(point.x,point.z,true)){focus=null;say('No clear path. Choose “Go straight there”.');}
        else walk.hurry(true);
      } else if (verb==='skip'&&point){move(point);show();}
      else if(verb==='order'&&!a.why&&(!point||near(at(),point))){
        if(a.key==='board'){
          held.clear();seated=true;
          showChallenge(w,HOST,{issue,settings,sound,onClose(){seated=false;held.clear();show();}});
          return;
        }
        const last=w.events[0]?.id;
        const result=issue(a.command);
        if(result.ok && seat) {
          if(!seat.active){end();return;}
          scene.setActivity({paused:false,speed:1});
        }
        message=result.ok?(result.said || (last!==w.events[0]?.id && w.events[0]?.text) || a.label):result.message||result.code;
        show();talk.scrollTop=0;
      }
    }
  });
  layer.listen(scene.canvas,'pointerdown',()=>{focus=null;show(false);});
  layer.onSize(()=>scene.resize());
  noise.open();
  if(road&&!settings.reducedMotion)guide();
  show(false);
  let stepping=0, wasGuided=false;
  layer.run(dt=>{
    if(ended||seated)return;
    if(seat&&!seat.active){end();return;}
    if(!scene.visible)scene.setVisible(true);
    syncKeys();
    if(walk.guided!==wasGuided){
      wasGuided=walk.guided;
      if(road)control('guide').textContent=wasGuided?'Stop walking':'Restart road';
    }
    if(focus&&!walk.guided){
      if(near(at(),focus))face(focus);
      else if(focus.text){move(focus);face(focus);}else say('The path is blocked. Choose “Go straight there”.');
      focus=null;
    }
    const position=at();
    alignHeight(position.raised);
    if(position.walking) {
      $('.way-hint')?.remove();
      if((stepping+=dt)>.52){stepping=0;if(noise.nodes)noise.thud(.055,250,.045);}
    }
    noise.crowd(seat ? (seat.def.party ? .1 : .16) : .24);
  });
  return true;
}
