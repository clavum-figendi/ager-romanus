import { economy } from './economy-engine.js';
import { agree } from './number-words.js';
import {appointed,appraisal} from './civic-year.js';
import { civil, dateHeading, dateText, LATIN_MONTHS, renamedMonth } from './civil-calendar.js';
import { latinNames } from './localization.js';
import { peoplesOf } from './towns.js';
import { electionForecast, projection } from './society.js';
import { sitsIn } from './house.js';
/** The months of the farmer's year, by the sun: tables of sowing and harvest use these, not the civil date. */
// The farmer’s tables retain the traditional names. Civil dates use the names of their year.
const MONTH_NAMES = ['March','April','May','June','Quinctilis','Sextilis','September','October','November','December','January','February'];
/** The twelve months of the farmer's year by the sun, from the spring; in Latin, by their Republican names. */
export const monthNames = () => latinNames() ? LATIN_MONTHS.slice(0, 12) : MONTH_NAMES;
/** The same months cut short for the head of a chart: three letters, four for the two that would otherwise be Qui and Sex. */
/**
 * Where the months of the calendar stand in a farming year, which follows the sun: `[at, month]`, the day on which each
 * begins, counted from the first of the twelve months of work. In 197 the calendar was a season ahead, and the corn that
 * ripens in the sun's June was cut in its September.
 */
export function civilMonths(w, first = w.day - w.day % 360) {
  const ptr=economy.month_marks(first,w.startYearBCE??240,!w.options.constitutionRevision);
  const marks=new Uint16Array(economy.memory.buffer,ptr,35), list=[];
  for(let i=1;i<=marks[0]*2;i+=2)list.push([marks[i],marks[i+1]]);
  return list;
}
/** The short name of a month of the calendar, put-in months too. */
export const civilShort = month => monthShort()[month] ?? 'Int.';
/** What the two renamed months are called in English, as the ten others are. */
const RENAMED = { Iulius: 'July', Augustus: 'August' };
/** The short name of the month in which a day falls. */
export function monthOf(w, day) {
  const c = civil(day, w.startYearBCE, !w.options.constitutionRevision), renamed = renamedMonth(c.month, c.yearBCE);
  return renamed ? (latinNames() ? renamed : RENAMED[renamed]).slice(0, 3) : civilShort(c.month);
}
const monthShort = () => monthNames().map(m => m.slice(0, /^(Quin|Sext)/.test(m) ? 4 : 3));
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
/** The player's own household group, for reading: its coin is the family purse, apart from the town's treasury. What the day has cost or brought every house is counted already, or it would seem to come of the next answer. */
export function familyOf(w) {
  if (!w.society) return null;
  const { actors, groups, player } = projection(w).society, me = actors.find(a => a.id === player);
  return groups.find(g => g.id === me?.group) ?? null;
}
/** Messengers on the road, soonest first: { command, sent, due }. */
export const errandsOf=w=>w.queue.filter(e=>e.type==='errand').map(e=>({command:e.data.command,sent:e.data.sent,due:e.day})).sort((a,b)=>a.due-b.due);
const ERRAND_NAMES={'realm.people':(w,c)=>`Envoys to the ${peoplesOf(w.options)[c.people]?.name??'border'}`,'realm.rome':()=>'Legate to Rome','society.negotiate':(w,c)=>`Delegation to ${w.neighbors[c.neighbor].name}`,diplomacy:(w,c)=>`Delegation to ${w.neighbors[c.neighbor].name}`,festival:()=>'Festival being made ready'};
/** What a messenger is about, in a few words. */
export const errandName=(w,c)=>ERRAND_NAMES[c.type](w,c);
/** The seat the player's household contests, and whether another household holds it. */
export const seatOf=w=>w.society?.offices.find(o=>o.id===w.society.primaryOffice);
export const outOfOffice=w=>{const seat=seatOf(w);return !!seat&&!sitsIn(w,seat,w.society.player);};
/** Passed over: the town has chosen another household at each of its last three votes. */
export const passedOver=w=>{if(appointed(w))return false;const last=(w.society?.elections??[]).filter(x=>x.office===w.society.primaryOffice).slice(-3);return last.length===3&&last.every(x=>x.winner!==w.society.player);};
/** A day index as day and month only, for ledgers where the year is plain from context. */
export const dayLabel=(w,day)=>dateText(day,w.startYearBCE);
/** The same with both years, for a sentence. */
export const fullDate=(w,day)=>dateText(day,w.startYearBCE,true);
/** How the next vote looks from the three constituencies' goodwill. A challenger must overcome the holder's margin, so needs more of it. */
export const votePrognosis=(w,forecast=electionForecast(w))=>{if(appointed(w))return appraisal(w).average>=60?'on course for appointment':'at risk of recall';if(forecast)return forecast.outlook;const mean=w.factions.reduce((n,f)=>n+f.support,0)/w.factions.length,out=outOfOffice(w);return mean>=(out?73:60)?(out?'likely won':'likely to hold'):mean>=(out?64:52)?'open':out?'out of reach for now':'likely lost';};
/**
 * A day as every page writes it: the Roman civil date with the year of the city, and beside it the Gregorian date. The two are different things. The first is the date
 * the town counted by, which may run weeks or months ahead of the sun (civil-calendar.js); the second says where in the year of the sun the day lies.
 */
export const dateLabel=dateHeading;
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
// The title of a piece of music keeps the spelling its composer gave it.
const AMERICAN = new RegExp(`\\b(${Object.keys(BRITISH).join('|')})\\b(?! Bound\\b)`, 'gi');
const respell = text => (/ /.test(text) || /^[A-Z]/.test(text)) && !/et al\.|\b(1[89]|20)\d\d\b|--|[{}=]|;(?! )|\.m?js\b/.test(text) ? text.replace(AMERICAN, w => { const r = BRITISH[w.toLowerCase()]; return w === w.toLowerCase() ? r : w === w.toUpperCase() ? w : r[0].toUpperCase() + r.slice(1); }) : text;
// Two sentences the rules write (and saved campaigns keep) are put right where they are shown: an office is taken, not
// "held" like a thing ("holds Prefect of the garrison"), and a lapsed petition's title is set off from the sentence about it.
const mended = text => text
 .replace('; witnesses disagree about its meaning. No supernatural outcome is inferred.', '. The witnesses disagree about what it means.')
 .replace('Reserve physical seed first.', 'Put aside enough seed before sowing.')
 .replace('Processing requires finite inputs and an available work slot.', 'Check the recipe, the stores and the work queue. Choose 1 to 20 batches and leave room for a job.')
 .replace(/ holds (Latin colonial magistracy)(?=; (?:the runner-up|civic powers))/, ' holds the $1')
  .replace(/ holds ([A-Z][^;]*?)(?=; (?:the runner-up|civic powers))/, (_, office) => ` takes office as ${office[0].toLowerCase()}${office.slice(1)}`)
  .replace(/^(.+) has expired; the petitioners remember\.$/, '“$1” went unanswered; the petitioners remember.')
  // A day is a day: the player has no other kind.
  .replace(/\b(\d+) game days\b/g, '$1 days');
export const shown = value => agree(respell(mended(String(value ?? '').replace(/ \((?:composite|inferred|schematic|gameplay office|fictional[^)]*)\)|; schematic Agyrium district, NOT surveyed ancient parcels/g, ''))));
/** A report as the rules wrote it, set for reading: a capital to begin with and large figures in thousands, except years and the numbers of inscriptions (CIL X 6087). The saved text is left as it is. */
export const prose = text => shown(text).replace(/^[a-z]/, c => c.toUpperCase()).replace(/(?<![\d.,]|[A-Z]²? )\d{4,}(?![\d.)]| BCE| CE)/g, d => Number(d).toLocaleString('en'));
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
export const CATEGORY_LABELS = {agriculture:'Agriculture',economy:'Economy',politics:'Council',religion:'Religion',region:'Region',external:'Rome',construction:'Works',population:'People',environment:'Environment',transport:'Transport',administration:'Administration'};
/** A horizontal gauge filled to a percentage. */
export const supplyBar = pct => `<span class="supply-bar"><i style="width:${pct}%"></i></span>`;
