import { consumeCommodity } from './logistics.js';
// Optional, once per campaign. Only a signed order changes the world. Dates,
// speakers, contracts and local choices are fiction. See the notes in each story.
import { localDay } from './local-weather.js';
import { townSupply, hasTownSupply } from './town-supply.js';
import { changeGroupWealth } from './society.js';
import { rememberHearing, reformed } from './residents.js';
import { governanceLevyIssue, plannedDilectus, departDilectus, republicanGovernance } from './republican-governance.js';

export const STORY_ORDER = 'civic.story';
const interval = 8, grace = 16, opening = 90;
export const STORY_LIMIT = opening + 3*(interval+grace);
const choice = (name, result, people, council, terms = {}) =>
  ({ name, result, people, council, coins:0, wages:0, food:0, ...terms });
const scene = (art, title, text, options) => ({art, title, text, options});

// The paintings are borrowed for their ground: low reedy shores for the Tiber mouth, a ford for the Liris.
// Each chapter is a function of the preceding decisions, never of UI state.
// Every path has an exit even if the public purse and stores are empty.
const river = {
  title:'Across the bar', goal:'Secure a share of the cargo for Ostia before the ship sails.',
  source:'Strabo, Geography 5.3.5',
  evidence:'Writing centuries after the 240 BCE opening, Strabo describes silt at the Tiber mouth and small craft unloading ships offshore. We borrow that problem for an earlier settlement. The barges, prices and cargo are invented. No imperial harbour or state grain fleet is assumed.',
  acts:[
    () => scene('aquileia-169','A sail beyond the shallows',
      'The master sounds the river mouth twice. His hull draws too much water. He will sell us part of his wheat if we get the rest across the bar. On the bank, two boatmen are already fighting over the hire.', [
        choice('Hire local boatmen','Local crews beach their shallow boats beside the landing. They know a second channel.',5,-2,{wages:135}),
        choice('Give a merchant the tow','The merchant supplies boats on credit. He keeps first claim on the wheat.',-3,5),
        choice('Fit out public boats','The carpenters insist on broad, shallow hulls. The town keeps the carrying rights.',3,3,{timber:45,wages:60,coins:45})
      ]),
    ([crew], {wet}) => scene('warehouse','A place to dry the sacks',
      (crew===2?'The merchant’s men have put their seals on the first consignment. ':'The first boat noses in. ') +
      (wet?'Rain drums on the sacks. A roof will cost extra today.':'The lower seams are dark with bilge water. A porter splits a sack to show you the damp.'), [
        choice('Rent a raised floor','Air passes below the planks. Even the bottom sacks dry out.',2,4,{coins:wet?165:95}),
        choice('Pay crews to turn the grain','The crews spread wheat thin on mats and keep watch in shifts.',6,-2,{wages:wet?140:65}),
        choice('Leave it on the bank','The lowest layer starts to sprout. The master cuts the offer in half.',-4,-3)
      ]),
    ([crew,store], {supply}) => scene('market','The measure on the quay',
      (store===3?'The master points to green shoots in the open sacks. ':'The master rubs a dry kernel between his teeth. ') +
      'His measure is a thumb narrower than ours. The crowd wants the two set side by side.', [
        choice('Weigh the lot in public','The buyer accepts the town measure. Both parties put a seal on it.',5,2,{coins:60,blocked:supply.market<100?'Serve half the homes with a market.':''}),
        choice('Settle in bread','Bread goes out to the households. The crews stay to finish the job.',6,-3,{food:180}),
        choice('Accept the master’s measure','Traders cheer a quick settlement. The crowd counts the missing scoops.',-6,5)
      ]),
    ([crew,store,measure], {supply,storm}) => {
      const load = (store===3?300:600) + (measure===1?120:0);
      const fee = (crew===2?270:crew===1?155:100) + (measure===3?70:0);
      return scene('ostia-wartime-218','The last crossing',
        'The master holds out a wax tablet. His wheat is still offshore. ' +
        (storm?'A squall has stopped the boats. Wait for calmer water or let the ship go.':
          crew===2?'Your creditor has added his fee to the price.':'The last boats are ready. Who takes the cargo?'), [
          choice('Buy the town’s share','The boatmen haul the wheat up the bank. Each sack passes under the public seal.',6,-2,
            {coins:fee,imports:load,blocked:storm?'Wait for the storm to clear.':!supply.granaries?'Finish a granary to receive the wheat.':''}),
          choice('Split the cargo with the crews','The public store keeps half. Households receive the other half before dusk.',9,-5,
            {coins:Math.ceil(fee/2),imports:load,food:load/2,blocked:storm?'Wait for the storm to clear.':crew===2?'The merchant holds first claim.':measure===3?'The crews refused the smaller measure.':''}),
          choice('Sell the carrying rights','The wheat goes upriver in private hands. The landing earns a fee and the town keeps no grain.',-5,6,{income:crew===2?80:190})
        ]);
    }
  ]
};

const levy = {
  title:'The twelve colonies', goal:'Decide what your district can spare for Rome without abandoning the families at home.',
  source:'Livy, 27.9–10 and 29.15',
  evidence:'In 209 BCE twelve Latin colonies, including Alba Fucens, pleaded exhaustion. Marcus Sextilius of Fregellae spoke for the eighteen that promised help. In 204 Rome imposed heavier demands on the twelve. You control one imagined district. Its response can diverge from the colony’s recorded position. The numbers, timetable and six-month absence use game rules.',
  acts:[
    (_, {alba}) => scene(alba?'alba-fucens-209':'fregellae-177','The consuls ask again',
      'Another demand for men and money. ' + (alba?'At Alba a father lays three belts on the steps. He has no sons left at home to wear them.':'At the Liris crossing an ox cart waits. The driver has been called up twice. This time his daughter holds the reins.'), [
        choice('Hear the families first','They name the farms that will need hands. A clerk takes down each claim.',6,-3,{coins:45}),
        choice('Use the landowners’ lists','The council vouches for its own lists. Smallholders doubt the exemptions.',-5,6),
        choice('Pay for a fresh count','Clerks go from door to door with wax tablets. Neither side can conceal a name.',4,3,{coins:130})
      ]),
    ([roll]) => scene('tenant-harvest','Whose hands will reap?',
      (roll===2?'A large estate claims all its sons are indispensable. ':'The clerk reads out the claims. ') +
      'A woman steps forward with a sickle. “My brothers can go. Who will bind the sheaves?”', [
        choice('Hire labourers now','The smallest farms have a promise of help. There are still hands to march.',6,-2,{wages:roll===1?100:160}),
        choice('Feed the families at public cost','Bread reaches the households, but the farms still lack hands.',5,-1,{food:260}),
        choice('Leave it to the patrons','The rich offer their own terms. The first tenants pledge part of the crop.',-6,6)
      ]),
    ([roll,fields], {supply}) => scene('road','The baggage train',
      (fields===1?'The hired hands have freed two carts. ':'A carter says his team is needed in the fields. ') +
      'The drivers want sound axles and a promise that they will be paid on return.', [
        choice('Repair the carts','The carts are ready. The army can travel without a second levy on the farms.',3,3,{timber:30,wages:45,blocked:supply.haul<100?'Connect three farms to the forum.':''}),
        choice('Hire an outside train','A contractor takes a deposit and guarantees transport.',-2,5,{coins:roll===2?100:165}),
        choice('Hold back the teams','The oxen stay on the farms. A contingent would have to carry its own stores.',4,-4)
      ]),
    ([roll,fields,carts], {alba}) => scene('levy','What shall the envoys say?',
      (alba?'Alba’s envoys plead exhaustion.':'Sextilius will speak for those who pledge help.') +
      ' The district clerk leaves a space for your seal. The men standing outside can hear every word.', [
        choice('Send a contingent','The names are read aloud. Men leave their tools by the door and shoulder their packs.',fields===1?-2:-8,7,{service:true}),
        choice('Send men and protect their homes','A clerk records the bread allowance beside each absent name. The column marches out together.',5,4,
          {service:true,food:240,blocked:roll===2?'The estates’ lists omit dependants.':carts===3?'No baggage train is ready.':''}),
        choice('Plead exhaustion','The district withholds its contingent. The men return to the fields and council elders brace for reprisals.',7,-9)
      ])
  ]
};

const market = {
  title:'The price of bread', goal:'Bring grain to the stalls and keep the poorest households in the market.',
  source:'Cato, On Agriculture 2 and 5 · Varro, On Agriculture 1.57',
  evidence:'Cato describes checking an estate’s stores, accounts and labour. Varro discusses keeping grain dry and safe from pests. Both write from the owners’ side. These sources inspire an imagined dispute, not a documented municipal ration system. Practices varied across the Mediterranean.',
  acts:[
    () => scene('narbo-45','A debt in grain',
      'A tenant brings a split tally stick. The other half is with his landlord, who says the rent was never paid. Grain meant for the stalls is under lock and key.', [
        choice('Pay for witnesses','Two neighbours remember the delivery. The tenant agrees to show his bins.',5,-2,{coins:65}),
        choice('Trust the estate accounts','The landlord keeps his claim and insists on naming the buyer.',-5,6),
        choice('Buy out the disputed rent','Both parties surrender their tallies and accept a public sale.',4,4,{coins:150})
      ]),
    ([claim], {wet}) => scene('granary','A hollow sound',
      (claim===2?'The steward opens the doors reluctantly. ':'The tenant turns the key. ') +
      'A porter taps the grain bins. One rings hollow. A trail of husks leads into a gap under the floor.', [
        choice('Lift the floor on timbers','The carpenters close the gap and lift the sacks off the earth.',4,2,{timber:35,wages:60}),
        choice('Hire sorters','The sound kernels are set aside. The damaged grain is lost.',5,-2,{wages:wet?125:75}),
        choice('Seal the bins again','The weevils go on feeding. Less will reach the market.',-5,3)
      ]),
    ([claim,store], {supply,seller}) => scene('housing','A queue before dawn',
      (store===3?'Word of spoilage has spread. ':'Flour dust hangs in the doorway. ') +
      'The dealer demands cash. “If they take meal on credit, what do I pay the carter?”', [
        choice('Pay a day’s wages in advance','Working families have coin to take to the stalls.',6,-2,{wages:110}),
        choice('Open the public bins','The crowd melts away with grain to grind at home.',5,1,{food:220,blocked:supply.market<100?'Serve half the homes with a market.':''}),
        choice('Let the patrons lend','The '+seller+' has his cash. A line of debtors forms outside the great house.',-5,6)
      ]),
    ([claim,store,dealer], {supply}) => scene('market','The first measure',
      (dealer===3?'The patron sends his steward to collect the debts. ':'The first buyers arrive before the carts. ') +
      'The disputed sacks are at the gate. Who will set the terms of sale?', [
        choice('Fund a public distribution','The sellers receive payment. Families take home a share from the public store.',8,-3,
          {food:store===3?360:180,coins:claim===3?50:115}),
        choice('Share the cost with the estates','The steward signs in front of the crowd. The estates cover the milling and the town provides bread.',6,5,
          {food:120,blocked:claim===2?'The landlord holds the claim.':store===3?'The grain was left to spoil.':dealer===3?'Patrons hold the debts.':supply.share<100?'Restore the supply of grain to the market.':''}),
        choice('Lease the right to sell','A dealer pays for the concession. Those without coin must wait outside.',-7,6,{income:125})
      ])
  ]
};

export function storyFor(w) {
  // A town with a constitution has matters of its own, each with an owner (src/polity/matters.js).
  if (w.constitution) return null;
  if (!w.civic?.roll || !hasTownSupply(w) || !republicanGovernance(w)) return null;
  // World-editor exports deliberately discard journals. Do not reopen a
  // story whose orders have already been baked into an authored origin.
  if (w.origin?.state.civic?.roll?.pleas.some(p=>p.kind==='story')) return null;
  if (w.startYearBCE===209 && ['alba-fucens-303','fregellae-209'].includes(w.options.scenario)) return levy;
  return ['colony','harbor','wartime-218'].includes(w.options.scenario) ? river : market;
}
export const storyOrders = w => w.journal.filter(e => e.command.type===STORY_ORDER);

// Reading the calendar is cheap enough for the clock. Resolve terrain, weather
// and eligibility only when displaying or authorising an actual decision.
export function storyClock(w) {
  const story=storyFor(w);
  if (!story) return null;
  const orders=storyOrders(w), stage=orders.length, last=orders.at(-1);
  const ready=last ? last.day+interval : 0, due=last ? ready+grace : opening;
  const done=stage===story.acts.length;
  if (!stage && w.day>=opening) return null;
  return {story,orders,stage,ready,due,done,expired:!done && w.day>=due};
}
export function validStoryHistory(w) {
  let after=0;
  return storyOrders(w).every(({day,command:c},i) => {
    const legal=c.stage===i && day>=after && day<(i?after+grace:opening);
    after=day+interval;
    return legal;
  });
}
export function storyPage(w) {
  const clock=storyClock(w);
  if (!clock) return null;
  const {story,orders,stage,done,ready,expired}=clock;
  const choices=orders.map(e=>e.command.choice);
  const {sky}=localDay(w);
  const conditions={wet:sky==='rain'||sky==='storm',storm:sky==='storm',alba:w.options.scenario==='alba-fucens-303',supply:townSupply(w),
    // The first release had a baker here, too early for most of these towns (Pliny, Natural History 18.107).
    seller:reformed(w)?'dealer':'baker'};
  const past=orders.map(({day},i)=>{
    const act=story.acts[i](choices.slice(0,i),conditions);
    const {name,result}=act.options[choices[i]-1];
    return {day,name,result,title:act.title,art:act.art};
  });
  const page={...clock,past};
  if (done && story===levy) {
    const agrees=(choices[3]===3)===conditions.alba;
    page.comparison=(agrees?'Your district followed the colony. ':'Your district broke with the colony. ')+
      (conditions.alba?'Livy puts Alba among the twelve that refused. Five years later the Senate demanded extra infantry, cavalry and money.':
        'Livy names Marcus Sextilius of Fregellae as spokesman for the eighteen colonies that pledged their support.');
  }
  if (expired || done || w.day<ready) return page;
  const act=story.acts[stage](choices,conditions);
  for (const o of act.options) {
    if (o.service) o.men=plannedDilectus(w);
    o.issue=objection(w,o);
  }
  return {...page,act};
}

function objection(w,o) {
  if (!w.authority.spend) return 'Only the sitting magistrate can seal the order.';
  if (o.blocked) return o.blocked;
  if (o.service) {
    const reason=governanceLevyIssue(w,true);
    if (reason) return reason.message;
    if (w.levyDue) return 'Settle the outstanding levy first.';
  }
  if (o.wages && !workers(w)) return 'No free labourers are available.';
  if (w.treasury<o.coins+o.wages) return 'The treasury cannot cover the cost.';
  if (w.timber<(o.timber||0)) return 'The yards lack timber.';
  if (w.grain+(o.imports||0)<o.food+(o.service?200:0)) return 'The public store lacks grain.';
  return '';
}
const workers=w=>w.society.groups.find(g=>g.cohort===0 && g.count && g.legalCondition!=='enslaved');
export function storyIssue(w,c) {
  const page=storyPage(w);
  if (!page?.act || page.stage!==c.stage) return 'This decision is not before you.';
  return page.act.options[c.choice-1].issue;
}
export function signStory(w,c,ctx,release) {
  const {story,act}=storyPage(w), o=act.options[c.choice-1];
  w.treasury+=(o.income||0)-o.coins-o.wages;
  if (o.timber) { w.timber-=o.timber; consumeCommodity(w,'timber',o.timber); }
  if (o.wages) changeGroupWealth(w,workers(w).id,o.wages);
  if (o.imports) {
    w.grain+=o.imports;
    w.stats.imported+=o.imports;
    w.stats.grainLedger.imports+=o.imports;
  }
  if (o.food) release(w,o.food,'releases');
  if (o.service) departDilectus(w,ctx);
  for (const faction of w.factions) {
    const delta=faction.id==='people'?o.people:faction.id==='landowners'?o.council:0;
    faction.support=Math.max(0,Math.min(100,faction.support+delta));
  }
  rememberHearing(w,'story',act.title,o);
  ctx.refresh();
  ctx.report('politics',story.title+' · '+act.title,o.name+'. '+o.result,'significant');
}
