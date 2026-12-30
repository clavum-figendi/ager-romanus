import { tally } from './number-words.js';
import { STORY_ORDER, STORY_LIMIT, storyClock, storyPage } from './embassies.js';
import { sceneArtURL } from './city-sprites.js';
import { ico } from './icons.js';
import { givenName, spokesman } from './residents.js';
import { dateLabel, escapeHTML as e, number as n } from './view.js';
import { disc } from './surety.js';

const numerals=['I','II','III','IV'];
const signed=value=>value>0?'+'+value:'−'+Math.abs(value);

export function storyLink(w, compact=false) {
  if (compact && w.day>=STORY_LIMIT) return '';
  const page=storyClock(w);
  if (!page || compact && (page.done || page.expired)) return '';
  const {story,ready,done,expired,stage}=page;
  const label=expired?'Lapsed':done?'Read the account':ready>w.day?(ready-w.day)+' d':numerals[stage]+' / IV';
  return `<button class="story-link" data-action="story" aria-haspopup="dialog">${ico('petition',20)}${e(story.title)} <b>${label}</b></button>`;
}

function terms(o) {
  return [
    o.coins && o.coins+' coins',o.wages && o.wages+' coins in wages',
    o.income && '+'+o.income+' coins',o.timber && o.timber+' timber',
    o.imports && '+'+(o.imports-o.food)+' grain stored',
    o.food && o.food+' grain shared',o.service && o.men+' away for 180 days · 200 grain',
    'Households '+signed(o.people),'Council '+signed(o.council)
  ].filter(Boolean).map(e).join(' · ');
}
function history(w,page) {
  return page.past.length?`<details><summary>Orders so far · ${page.past.length}</summary>
    <ol>${page.past.map(order=>`<li>${e(dateLabel(order.day,w.startYearBCE))} · <strong>${e(order.name)}</strong><br>${e(order.result)}</li>`).join('')}</ol></details>`:'';
}
function pageHTML(w,page,canWalk) {
  const {story,stage,ready,due,done,expired,past,act}=page;
  const last=past.at(-1), current=act??last;
  const art=sceneArtURL(current.art);
  const petitioner=spokesman(w,{kind:'story'});
  const house=w.civic.roll.homes.find(h=>h.id===petitioner?.home);
  const strict=w.options.information==='strict';
  const supplies=strict?'':`<div class="story-stores">${[['coin',w.treasury,'coins'],['grain',w.grain,'grain'],['timber',w.timber,'timber']].map(([icon,held,unit])=>`<span>${ico(icon)} ${n(held)} ${unit}</span>`).join('')}</div>`;
  const status=expired?'Hearing lapsed':done?'The outcome':act?'Chapter '+numerals[stage]+' of IV':'Order sealed';
  const headline=expired?'The delegation has gone':done?last.name:current.title;
  const text=expired?'Sixteen days passed without a reply. Earlier orders stand.':act?act.text:last.result;
  const actions=act ? `<div class="story-timing">Decide within ${tally(due-w.day, 'days')}</div>
    <div class="story-choices">${act.options.map((o,i)=>`<button data-sign="${i+1}" ${o.issue?'disabled':''}>
      <b>${numerals[i]}</b><span><strong>${e(o.name)}</strong><small>${terms(o)}</small>${o.issue?`<em>${e(o.issue)}</em>`:''}</span>
    </button>`).join('')}</div>` : done||expired ?
    `<button class="cta" data-return>${ico('city',22)} Back to the town</button>` :
    `<button class="cta" data-resume>${ico('play',22)} Play to the next chapter · ${tally(ready-w.day, 'days')}</button>
      <small>Town life continues. Time will pause when the delegation returns.</small>`;
  return `<div class="story-scene">
    ${art?`<img src="${art}" alt="">`:''}
    <div><div class="story-kicker">A civic story</div><h2>${e(story.title)}</h2><p>${e(story.goal)}</p>
    <div class="story-track" aria-label="${stage} of 4 orders sealed">${numerals.map((v,i)=>`<span class="${i<stage?'sealed':i===stage?'now':''}">${v}</span>`).join('')}</div></div>
  </div>
  <div class="story-page">
    <button class="story-back" data-return aria-label="Close story">${ico('close',24)}</button>
    <div class="story-kicker">${status} · ${e(dateLabel(w.day,w.startYearBCE))}</div>
    <div data-business-clock></div>
    <h3 id="story-heading">${e(headline)}</h3>
    ${petitioner && act?`<div class="story-voice">Speaking for the households · ${e(givenName(petitioner.name))} · House ${petitioner.home}</div>`:''}
    <p>${e(text)}</p>
    ${page.comparison?`<p class="story-record">${e(page.comparison)}</p>`:''}
    ${supplies}${actions}
    ${w.map.tiles[house?.tile]?.building?.condition >= 25 ? `<button class="story-visit" data-visit="${house.tile}">${ico('housing',20)} ${canWalk ? 'Walk to house' : 'View on the town plan · House'} ${house.id}</button>` : ''}
    ${history(w,page)}
    ${disc('partly', `<p>${e(story.evidence)}</p><p class="source">${e(story.source)}</p>`)}
  </div>`;
}

// The modal owns no campaign state. On every seal, even after an unsuccessful
// order, rebuild it from the authoritative world and the accepted journal.
export function showStory(w, issue, walk, resume, clock, canWalk) {
  const dialog=document.createElement('dialog');
  dialog.className='civic-story';
  dialog.setAttribute('aria-labelledby','story-heading');
  document.body.append(dialog);
  function render() {
    const page=storyPage(w);
    if (!page) { dialog.remove(); return; }
    dialog.innerHTML=pageHTML(w,page,canWalk);
    clock?.();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    dialog.querySelector('.story-back').focus({preventScroll:true});
    dialog.querySelectorAll('[data-return]').forEach(b=>b.onclick=()=>dialog.close());
    dialog.querySelectorAll('[data-sign]').forEach(b=>b.onclick=()=>{
      const result=issue({type:STORY_ORDER,stage:page.stage,choice:Number(b.dataset.sign)});
      render();
      if (!result.ok) {
        const warning=document.createElement('p');
        warning.role='alert';
        warning.textContent=result.message||'The town could not record the order.';
        dialog.querySelector('.story-page').prepend(warning);
      }
    });
    const visit=dialog.querySelector('[data-visit]');
    if(visit)visit.onclick=()=>{ dialog.close(); walk(Number(visit.dataset.visit)); };
    const play=dialog.querySelector('[data-resume]');
    if (play) play.onclick=()=>{ dialog.close(); resume(); };
  }
  dialog.addEventListener('civic-time', () => {
    const top = dialog.scrollTop;
    render();
    dialog.scrollTop = top;
  });
  dialog.onclose=()=>{
    dialog.remove();
    if (!document.body.classList.contains('photo')) document.querySelector('#world')?.focus({preventScroll:true});
  };
  render();
}
