import {appointed,appraisal} from './civic-year.js';
import { civil, civilYear, yearLabel, romanDay, CIVIL_MONTHS, LATIN_MONTHS } from './civil-calendar.js';
import { latinNames } from './latin-names.js';
import { townOf } from './towns.js';
import { electionForecast } from './society.js';
import { sitsIn } from './house.js';
/** The months of the farmer's year, by the sun: tables of sowing and harvest use these, not the civil date. */
// Quinctilis and Sextilis, as in every date the game gives: they became July and August under Caesar and Augustus.
const MONTH_NAMES = ['March','April','May','June','Quinctilis','Sextilis','September','October','November','December','January','February'];
/** The twelve months of the farmer's year by the sun, from the spring; in Latin, by their Republican names. */
export const monthNames = () => latinNames() ? LATIN_MONTHS.slice(0, 12) : MONTH_NAMES;
/** The same months cut short for the head of a chart: three letters, four for the two that would otherwise be Qui and Sex. */
export const monthShort = () => monthNames().map(m => m.slice(0, /^(Quin|Sext)/.test(m) ? 4 : 3));
const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** The forum parcel of a map, from which a place is reckoned. */
export const forumOf = map => map.tiles.find(t => t.building?.type === 'forum') ?? null;
/** Where a parcel lies, in words a player can find on the map: its bearing and distance from the forum (the sheet has north at the top). */
export function whereabouts(map, tile, forum = forumOf(map)) {
  if (!tile) return '';
  if (!forum) return `${tile.x + 1}, ${tile.y + 1}`;
  const dx = tile.x - forum.x, dy = tile.y - forum.y, d = Math.max(Math.abs(dx), Math.abs(dy));
  return d <= 1 ? 'by the forum' : `${d} lots ${WINDS[(Math.round(Math.atan2(dx, -dy) / (Math.PI / 4)) + 8) % 8]} of the forum`;
}
/** The player's own household group: its coin is the family purse, apart from the town's treasury. */
export const familyOf=w=>w.society?.groups.find(g=>g.id===w.society.actors.find(a=>a.id===w.society.player)?.group)??null;
/** Messengers on the road, soonest first: { command, sent, due }. */
export const errandsOf=w=>w.queue.filter(e=>e.type==='errand').map(e=>({command:e.data.command,sent:e.data.sent,due:e.day})).sort((a,b)=>a.due-b.due);
const ERRAND_NAMES={'realm.people':(w,c)=>`Envoys to the ${townPeoples(w)[c.people]?.name??'border'}`,'realm.rome':()=>'Legate to Rome','society.negotiate':(w,c)=>`Delegation to ${w.neighbors[c.neighbor].name}`,diplomacy:(w,c)=>`Delegation to ${w.neighbors[c.neighbor].name}`,festival:()=>'Festival being made ready'};
const townPeoples=w=>townOf(w.options.scenario)?.peoples??[];
/** What a messenger is about, in a few words. */
export const errandName=(w,c)=>ERRAND_NAMES[c.type](w,c);
/** The seat the player's household contests, and whether another household holds it. */
export const seatOf=w=>w.society?.offices.find(o=>o.id===w.society.primaryOffice);
export const outOfOffice=w=>{const seat=seatOf(w);return !!seat&&!sitsIn(w,seat,w.society.player);};
/** Passed over: the town has chosen another household at each of its last three votes. */
export const passedOver=w=>{if(appointed(w))return false;const last=(w.society?.elections??[]).filter(x=>x.office===w.society.primaryOffice).slice(-3);return last.length===3&&last.every(x=>x.winner!==w.society.player);};
/** A day index as day and month only, for ledgers where the year is plain from context. */
export const dayLabel=(w,day)=>dateLabel(day,w.startYearBCE??240).split(' · ')[0];
/** How the next vote looks from the three constituencies' goodwill. A challenger must overcome the holder's margin, so needs more of it. */
export const votePrognosis=w=>{if(appointed(w))return appraisal(w).average>=60?'on course for appointment':'at risk of recall';const forecast=electionForecast(w);if(forecast)return forecast.outlook;const mean=w.factions.reduce((n,f)=>n+f.support,0)/w.factions.length,out=outOfOffice(w);return mean>=(out?73:60)?(out?'likely won':'likely to hold'):mean>=(out?64:52)?'open':out?'out of reach for now':'likely lost';};
export function dateLabel(day,startYearBCE=240) {
 // The civil date, as the town counted it: republican months of 31 and 29 days, an intercalary month when the pontiffs
 // put one in, and a calendar that may run weeks or months ahead of the sun (see civil-calendar.js).
 const c = civil(day, startYearBCE);
 return `${latinNames() ? romanDay(c) : `${c.day} ${CIVIL_MONTHS[c.month]}`} · ${yearLabel(civilYear(c))}`;
}
export function season(day) { return ['Spring','Summer','Autumn','Winter'][Math.floor(day % 360 / 90)]; }
export function number(value) { return Math.round(Number(value) || 0).toLocaleString('en-US'); }
/** Source notes written as "Label: https://…" become a link on the label; anything else is shown as written. */
export const sourceLinks = list => list.map(s => { const m = /^(.*?):\s*(https?:\/\/\S+)$/.exec(s); return m ? `<a href="${escapeHTML(m[2])}" target="_blank" rel="noopener noreferrer">${escapeHTML(m[1])}</a>` : escapeHTML(s); }).join(' · ');
/** A neighbour's report: its estimate in plain units and how stale it is. */
export const reportLine = o => `${o.subject === 'price' ? (o.estimate / 100).toFixed(2) + ' coins a measure' : '≈ ' + number(o.estimate) + ' grain'} · ${o.confidence}% sure · ${o.age < 60 ? o.age + ' days' : o.age < 720 ? Math.round(o.age / 30) + ' months' : Math.round(o.age / 360) + ' years'} old`;
// The record marks an invented person, a drawn-for-play parcel or an office of the game's own making "(composite)",
// "(inferred)", "(schematic)" or "(gameplay office)"; the screen shows the bare name. A person the sources name is underlined and opens a reference (see personHTML); an invented one is plain.
// One spelling on screen. The rules' own texts (and content packs) keep whatever spelling they were written in, because
// they are part of saved state; prose is respelled where it is shown. Identifiers (one lower-case word), citations, command lines and code are left alone.
const BRITISH = { labor: 'labour', laborer: 'labourer', laborers: 'labourers', laboring: 'labouring', harbor: 'harbour', harbors: 'harbours', defense: 'defence', defenses: 'defences', neighbor: 'neighbour', neighbors: 'neighbours', neighboring: 'neighbouring', favor: 'favour', favors: 'favours', favorable: 'favourable', honor: 'honour', honors: 'honours', honoring: 'honouring', honored: 'honoured', favored: 'favoured', favoring: 'favouring', neighborhood: 'neighbourhood', plow: 'plough', plowing: 'ploughing', traveler: 'traveller', travelers: 'travellers', theater: 'theatre' };
const AMERICAN = new RegExp(`\\b(${Object.keys(BRITISH).join('|')})\\b`, 'gi');
const respell = text => (/ /.test(text) || /^[A-Z]/.test(text)) && !/et al\.|\b(1[89]|20)\d\d\b|--|[{}=]|;(?! )|\.m?js\b/.test(text) ? text.replace(AMERICAN, w => { const r = BRITISH[w.toLowerCase()]; return w === w.toLowerCase() ? r : w === w.toUpperCase() ? w : r[0].toUpperCase() + r.slice(1); }) : text;
// Two sentences the rules write (and saved campaigns keep) are put right where they are shown: an office is taken, not
// "held" like a thing ("holds Prefect of the garrison"), and a lapsed petition's title is set off from the sentence about it.
const mended = text => text
 .replace('Reserve physical seed first.', 'Put aside enough seed before sowing.')
 .replace('Processing requires finite inputs and an available work slot.', 'Check the recipe, the stores and the work queue. Choose 1 to 20 batches and leave room for a job.')
 .replace(/ holds (Latin colonial magistracy)(?=; (?:the runner-up|civic powers))/, ' holds the $1')
  .replace(/ holds ([A-Z][^;]*?)(?=; (?:the runner-up|civic powers))/, (_, office) => ` takes office as ${office[0].toLowerCase()}${office.slice(1)}`)
  .replace(/^(.+) has expired; the petitioners remember\.$/, '“$1” went unanswered; the petitioners remember.')
  // A day is a day: the player has no other kind.
  .replace(/\b(\d+) game days\b/g, '$1 days');
export const shown = value => respell(mended(String(value ?? '').replace(/ \((?:composite|inferred|schematic|gameplay office|fictional[^)]*)\)|; schematic Agyrium district, NOT surveyed ancient parcels/g, '')));
/** A report as the rules wrote it, set for reading: a capital to begin with and large figures in thousands. The saved text is left as it is. */
export const prose = text => shown(text).replace(/^[a-z]/, c => c.toUpperCase()).replace(/(?<![\d.,])\d{4,}(?![\d.]| BCE| CE)/g, d => Number(d).toLocaleString('en'));
/** Patrons and commissioners the sources name, by the short form of the name the game uses. */
const REAL_PEOPLE = new Set(['Gaius Lutatius', 'Lucius Manlius', 'Gnaeus Cornelius Scipio', 'Quintus Minucius Thermus', 'Lucius Canuleius', 'Lucius Licinius Crassus', 'Gaius Julius Caesar', 'Claudius Marcellus', 'Apollodorus Pyragrus']);
const bare = name => String(name ?? '').replace(/ \((?:composite|inferred|schematic)\)/g, '');
/** Whether the sources name this person (as opposed to a typical figure the game invents). */
export const isRealPerson = name => REAL_PEOPLE.has(bare(name));
/**
 * A person's name for the screen. A real person is underlined and opens a reference search in a new tab, so their
 * history can be checked; an invented one is plain text. `real` forces the link (every consul in the Fasti is real);
 * `hint` narrows the search (an office and year).
 */
export const personHTML = (name, { real = isRealPerson(name), hint = 'Roman Republic' } = {}) => real
  ? `<a class="real-person" href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(`${bare(name)} ${hint}`)}" target="_blank" rel="noopener" title="A person the sources name. Opens a reference search.">${escapeHTML(name)}</a>` : escapeHTML(name);
export function escapeHTML(value) { return shown(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
export {foodSummary} from './food-summary.js';
export function guideSteps(world) {
 const commands = world.journal.map(j=>j.cmd||j.command||j);
 const sites = type => commands.filter(c => c.type === 'build' && c.building === type).map(c => world.map.tiles[c.tile]).filter(Boolean);
 const wells = sites('well').filter(t => t.building?.type === 'well');
 const well = wells.find(t => t.building.progress < 100);
 const roads = sites('road'), road = roads.find(t => t.building?.type === 'road');
 const harvest = world.options?.information !== 'strict' && world.queue?.find(item => item.type === 'harvest');
 return [
  {title:'Make water a public good',text:well ? `Your well is ${well.building.progress}% complete. Resume time and keep workers free until it opens.` : 'Choose Well under Water. Build on public land near homes, then let the builders finish.',done:wells.some(t => t.building.progress === 100),tool:'well',tile:well?.id},
  {title:'Open a new street',text:road ? `Street under construction · ${road.building.progress}% complete. Resume time to finish it.` : 'Draw a street from a forum road towards private land. Confirm the route and let the crew finish a tile.',done:roads.some(t => t.road),tool:'road',tile:road?.id},
  {title:'A town cannot live alone',text:'Open Trade, then Neighbours & supply, and arrange a grain purchase. Watch it travel rather than appear instantly.',done:commands.some(c=>c.type==='import'||c.type==='convoy'),panel:'region'},
  {title:'Feed the households',text:'Public grain is not yet on the table. In Accounts, choose Distribute or open a ration.',done:commands.some(c=>c.type==='release')||world.ration,panel:'economy'},
  {title:'Bring in the harvest',text:harvest ? `Harvest in ${harvest.day - world.day} days. Leave workers free to gather it.` : 'Let time run and keep workers free for harvest.',done:!!world.stats?.harvestHistory?.length||(!harvest && world.day>=240),panel:'economy'},
  {title:'A place worth keeping',text:`${Math.max(0, 360-world.day)} days until the first year ends. Keep the town fed and the treasury solvent.`,done:world.day>=360,panel:'chronicle'}
 ];
}
export const CATEGORY_LABELS = {agriculture:'Agriculture',economy:'Economy',politics:'Council',religion:'Religion',region:'Region',external:'Rome',construction:'Works',population:'People',environment:'Environment',transport:'Transport',administration:'Administration'};
/** A horizontal gauge filled to a percentage. */
export const supplyBar = pct => `<span class="supply-bar"><i style="width:${pct}%"></i></span>`;
