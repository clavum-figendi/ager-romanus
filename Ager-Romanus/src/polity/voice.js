// What the older engine reports and asks, said as people of a governed town would say it. The engine keeps its own words
// in worlds without a constitution, where they are fixed by the hashes of released campaigns. Nothing here changes a
// result: numbers of coins, grain, men and days stay, and what an answer does to people is told in words.
import { sicilian as greek } from '../founding.js';
import { getBuildings } from '../content.js';
import { roll, upper } from '../kernel.js';
import { recordOf, yearNow } from './state.js';

// ── What an answer does to people ──
const FEELS = Object.freeze({
  trust: ['they will trust you more', 'they will trust you less'], influence: ['it will be liked at Rome', 'it will not be liked at Rome'], priests: ['the priests approve', 'the priests are offended'],
  commons: ['ordinary people like it', 'ordinary people resent it'], landed: ['the owners of land like it', 'the owners of land resent it'], defence: ['the town is safer for it', 'the town is weaker for it'],
  resentment: ['they will remember it against you', 'the grudge fades'], strength: ['they grow bolder', 'they grow weaker'], standing: ['your name gains', 'your name suffers'],
});
const KIN = Object.freeze({ 'common households': 'commons', 'landed council': 'landed', 'their strength': 'strength', 'your house’s standing': 'standing', 'house’s standing': 'standing' });
const MARK = '(?:their strength|(?:your )?house’s standing|common households|landed council|trust|influence|priests|commons|defence|resentment) [+−]\\d+';
const RUN = new RegExp(`(?:${MARK})(?:, (?:and )?${MARK})*`, 'gi');
const clause = m => { const [, what, sign] = m.match(/^(.*) ([+−])\d+$/), key = what.toLowerCase(); return FEELS[KIN[key] ?? key][sign === '+' ? 0 : 1]; };
/** Takes the bare scores out of a sentence: "Trust +15, influence +3; the men leave the fields" becomes what a person would expect. */
export const plain = text => /[+−]\d/.test(text) || / influence$/.test(text) ? text
  .replace(/ · \d+ influence$/, ' · a favour used up at Rome')
  .replace(/The other: −\d+/g, 'The other will not forget it')
  .replace(RUN, (run, at) => { const said = run.split(/, (?:and )?/).map(clause).join(', and '); return at === 0 || /[.:] $/.test(text.slice(Math.max(0, at - 2), at)) && text[at - 2] === '.' ? upper(said) : said; }) : text;

// ── Reports ──
const n = (text, i = 0) => (text.match(/\d[\d,]*/g) ?? [])[i] ?? '';
const plural = (k, one, many = `${one}s`) => +k === 1 ? `one ${one}` : `${k} ${many}`;
const pick = (w, list) => list[roll(w, 'voice', w.nextEvent, list.length)];
/** What people notice on the day that a work of each kind is finished. */
const FINISHED = Object.freeze({
  well: 'The first bucket comes up brown, the second grey and the third clear. There is a queue by noon.', cistern: 'Now it has to rain.', fountain: 'The water runs day and night, and somebody has already washed a tunic in it.', aqueduct: 'Children have been running beside the water since daybreak to see which of them is faster.', baths: 'The floor is warm. Old men who swore that they would never go in are the last to come out.',
  market: 'The dealers have already quarrelled about the pillar nearest the street.', macellum: 'Fish on one side and meat on the other, and scales that everybody can see.', granary: 'Raised floor, dry air, one door and two keys.', warehouse: 'It smells of new timber. By next month it will smell of fish.', landing: 'A boat ties up before the last post is set.', harbor: 'The first ship comes in slowly, with a man sounding at the bow.', emporium: 'The shipmasters walk up and down in it and say that they have seen larger.', shipyard: 'There is a keel on the slip the same evening.', fishery: 'Those who live downwind have been to see you already.',
  temple: 'The doors are opened, and those outside can see the god.', shrine: 'Somebody has left a honey cake there before you arrive.', curia: 'The councillors try the benches. The back row is the first to fill.', comitium: 'Somebody climbs the steps and says a few words, to hear how they carry.', forum: 'People stand about in it. That is what it is for.', basilica: 'It rains, and for the first time nobody goes home.', theatre: 'A boy on the highest step can hear a coin fall below.', monument: 'People stop, look up, and read out the name.', necropolis: 'The first family to use it asks for the place by the road.', porticus: 'There is shade on both sides of the street.',
  wall: 'You walk along the top of it. The country looks further away.', tower: 'From the top you can see who is coming, half a day before he arrives.', barracks: 'The young men are told to keep the noise down after dark.', firewatch: 'Buckets, hooks, ropes and two men who sleep in their boots.', clinic: 'The healer has hung up his jars and asks who is to pay for the lint.', road: 'The first cart goes over it without a jolt, and the driver looks back.', bridge: 'Everybody has to walk across it once.', housing: 'A family carries in its bed, its hearth gods and a goose.',
});
const role = (w, name) => { const d = Object.values(getBuildings(w)).find(b => b.name === name); return d?.role ?? ''; };
const SIGNS = Object.freeze({
  'distant thunder': 'Thunder on a clear morning. Two people heard it, and they do not agree on which side.', 'an unusual bird flight': 'Six crows went over the temple in a line, or seven. It depends who tells it.', 'a damaged offering vessel': 'The bowl for the offerings was found cracked. The attendant says that it was cracked last year.',
});
/** Reports by their title. A function gives `[title, text]`; null leaves the report unsaid. */
const REPORTS = new Map(Object.entries({
  'The council answers': () => null,                                 // the desk says who decided it, and how
  'A costly exemption': () => ['Excuses, and a present', 'No men have gone. The clerk who took the money wrote down what it was for, and the road is still watched.'],
  'An ambiguous report': (w, text) => ['A sign, perhaps', SIGNS[Object.keys(SIGNS).find(k => text.startsWith(k))] ?? text],
  'The civic feast': w => ['Three days of holiday', pick(w, ['Oxen first, then bread and wine. The guests from the next town sing something, and most people know the second verse.', 'Nobody works. The fires burn until morning, and there are two fights and an engagement.', 'The best pieces go to the altar and the rest go round. Those who had no meat since the last feast have it now.'])],
  'Regional agreement': (w, text) => ['An agreement with a neighbour', { commerce: 'Their dealers will have a corner of your market, and yours one of theirs. Your own shopkeepers had hoped for something else.', sanctuary: 'You will keep one festival together, each paying for its own ox.', boundary: 'The stones stay where they are, and two men from each side have sworn to it.' }[text.split(' ')[0]] ?? 'Hands were shaken on it.'],
  'A private courtyard takes shape': (w, text) => ['A house with a courtyard', /Crowding/.test(text) ? 'A family with money has found a plot on a good street. It buys its timber and stone from the town.' : text],
  'Private courtyard house completed': () => ['A family moves in', FINISHED.housing],
  'Private workshop commissioned': () => ['Somebody opens a workshop', 'A family has put its savings into a kiln, a loom or a forge, on a street where carts can stop.'],
  'Harvest gathered': (w, text) => ['Harvest gathered', `${n(text)} measures are in the barns of the twenty estates around the town${+n(text, 1).replace(/,/g, '') ? `, and ${n(text, 1)} have come to the public store` : ''}. ${w.labor * 5 < w.population ? 'There were too few hands for it, and some of the corn was cut late. ' : ''}${text.split('%.')[1]?.trim() ?? ''}`.trim()],
  'A dry growing season': (w, text) => ['A dry spring', +n(text) < 70 ? 'The corn is short and yellow. Old men compare it with years that nobody likes to remember.' : 'The corn is thin on the slopes. If it rains this month, it may still come to something.'],
  'The growing season': (w, text) => ['The corn is up', +n(text) >= 100 ? 'It is up to the thigh and as thick as a brush. The farmers say that it could still go wrong.' : 'It is an ordinary year so far, they say, and touch wood.'],
  'A service cohort departs': (w, text) => ['The men leave for the army', `${n(text)} men go out by the main gate with grain for the march. They are away for half a year. Their mothers walk with them as far as the first milestone.`],
  'Service cohort returns': () => ['The men are back', 'They come up the road in twos and threes, browner and thinner. Some went the other way when the oath was loosed, and will be a day or two.'],
  'Convoy safely arrived': (w, text) => ['A convoy comes in', `${n(text)} measures of grain ${/public granary/.test(text) ? 'go into the public store' : 'go to the dealers'}.`],
  'Grain contracted': (w, text) => { const m = text.match(/^(\d+) grain leaves (.+) by (\w+); arrival in (\d+) days/); return ['Grain is on its way', m ? `${m[1]} measures from ${m[2]}, by ${m[3]}. ${upper(plural(m[4], 'day'))}, if nothing happens.` : text]; },
  'Grain held at the transfer': (w, text) => ['Grain waits where the road changes', text.replace(/grain from/, 'measures from').replace('awaits passage. The carrier will try again tomorrow.', 'cannot go on today. The carrier tries again tomorrow.')],
  'River convoy delayed': () => ['The barges have tied up', 'The river is too high. Five days, the bargemen say, and ask for wine.'],
  'Grain reaches households': (w, text) => ['Grain reaches households', `${n(text)} measures are handed out from the public store.`],
  'Household observances': (w, text) => ['Offerings at home', `Cakes and incense in every house: ${n(text)} measures of grain and ${n(text, 1)} coins, and a slow day at work.`],
  'Households leave': (w, text) => ['Hungry people leave', `${upper(plural(n(text), 'person', 'people'))} ${+n(text) === 1 ? 'has' : 'have'} gone, with what they could carry. Nobody saw them off.`],
  'Hannibal reaches northern Italy': () => ['Hannibal is in Italy', 'He has come over the Alps, late in the year, with elephants. Merchants from the north say so, and they are frightened. The roads are no longer safe, Rome wants men and grain, and prices will follow.'],
  'News from Lake Trasimene': () => ['The army at Lake Trasimene is gone', 'The consul Flaminius marched along the shore in a morning mist, and Hannibal was on the hills above. The consul is dead. So are fifteen thousand others (Livy 22.7). There is nothing between him and the south.'],
  'The war after Cannae': () => ['After Cannae', 'Towns that swore to stand by Rome are opening their gates to Hannibal. Nobody is sure any longer whose the next town is, and carts go in company or not at all.'],
  'New consuls at Rome': (w, text) => ['New consuls at Rome', recordOf(w).status === 'latin-colony' || recordOf(w).status === 'roman-colony' ? `${text.split('. The town')[0].replace(/ and press the towns hard for men$/, '')}. ${/press the towns/.test(text) ? 'They want more men from the towns this year.' : 'They ask the towns for no more men than usual.'}` : `${text.split('. The town')[0].replace(/ and press the towns hard for men$/, '')}. Your letters will have to begin with their names.`],
  'Fever among households': (w, text) => /limits illness/.test(text) ? ['Fever in some houses', 'The neighbours take in water and broth, and most of those who are ill get up again.'] : ['Fever in some houses', 'It goes from bed to bed where people sleep close together and eat badly. Somebody has to fetch them clean water.'],
  'Fire in a courtyard': (w, text) => ['Fire in a courtyard', /limits the damage/.test(text) ? 'There was a well close by, and enough neighbours. The roof has to be made again.' : 'The timber was dry and the water was far away. A family sleeps in the portico tonight.'],
  'Flooded stores and swollen water': (w, text) => ['Water in the store', `${n(text)} measures of public grain are spoiled. The river is too high for boats, and will be for a fortnight.`],
  'Goods spoil in crowded stores': (w, text) => ['Goods spoil for want of room', `The store-houses are full to the door, and ${n(text)} loads of goods have gone bad. The town needs another store-house, or should sell.`],
  'Grain spoils outside the granary': (w, text) => ['Grain rots under an awning', `There is no room for it under a roof. ${n(text)} measures a month are lost.`],
  'Maintenance deferred': () => ['Nothing has been mended', 'There was no money for repairs. A gutter has come down in the forum, and the roads are worse than last year.'],
  'Material delivered': (w, text) => ['Material delivered', `${n(text)} loads of ${text.split(' ')[1]} have come in.`],
  'Grain is becoming dear': () => ['Bread is getting dear', 'There is less grain about, and those who have it know it.'],
  'Land purchased': () => ['The town buys a plot', 'The owner and the magistrate shake hands on it before seven witnesses.'],
  'Public work removed': (w, text) => ['Pulled down', 'The ground is clear. Nothing in it was worth keeping.'],
  'Carrier released': (w, text) => ['A carrier has served his time', `The man who carried from ${text.split(' · ')[0]} is free again, and asks what everybody else asks.`],
  'Signal watch ends': () => ['The lookouts come down', 'Their time is up, and the beacon stands without anybody to light it.'], 'Water round ends': () => ['The water carriers have finished', 'Their ninety days are over. They can be hired again.'],
  'Late-summer fever': (w, text) => ['Late-summer fever', text.replace(/^1 household near the marsh fall ill/, 'One household near the marsh falls ill').replace(/ Drain the marsh and build on higher ground\.$/, ' It is worst where the ground is low and the water stands.')],
  'No extra settlers': () => ['No more than was promised', 'Rome enrols the settlers for Cosa, and nobody there spoke up for a larger number.'],
  'Voters return from Rome': (w, text) => ['The voters are back from Rome', /lighten/.test(text) ? `${n(text)} men are home. They were counted, and the new consuls ask the town for fewer men this year.` : `${n(text)} men are home. They say that nobody noticed them.`],
  'Citizens set out for the comitia': (w, text) => ['They set out to vote at Rome', `${n(text)} heads of households walk to Rome to choose the consuls. ${upper(n(text, 1))} of them go behind their patrons. They are away for ${n(text, 2)} days.`],
  'Civic readiness funded': () => ['A month of order', 'Six men go round the stores, read the lists and take turns at the gates by night. Some old grain is handed out before it spoils.'],
  'Comitia called at Rome': (w, text) => ['The consuls are to be elected', `The day has been named at Rome. Those who mean to vote must leave in ${n(text)} days. The town may pay for the journey of the poorer ones.`],
  'The first comfortable house': (w, text) => ['Somebody builds a better house', `There is water near, bread to be had and a street in front of it. ${upper(n(text))} people can live where ${n(text, 1)} did.`],
  'Rome threatens the colony': () => ['Rome is keeping a list', 'The town’s name was read out in the senate, among those who have not paid. The owners of land have not slept well since.'],
}));
/** Titles that contain a name, or a whole family of them. */
const PATTERNS = [
  [/ remembers the hearing$/, () => null], [/ brings a charge against you$/, () => null],       // an accusation in a governed town names a deed, and can be answered (matters.js)
  [/^(.+) commissioned$/, (w, m) => [m.input, 'Six men are on the site, with the timber and the stone.']],
  [/^(.+) completed$/, (w, m) => [m.input, FINISHED[/fountain/i.test(m[1]) ? 'fountain' : role(w, m[1])] ?? 'The scaffolding comes down. People walk round it and say what they would have done.']],
  [/^Regional transport disruption$/, (w, m, text) => { const road = text.match(/^The (.+?) road/)?.[1] ?? 'main'; return [`The ${road} road is closed`, `${{ 'command-post': 'An army is on it, with its baggage.', 'provincial-city': 'The governor’s carts have taken it for the grain.' }[recordOf(w).status] ?? 'Troops for the war are marching along it.'} It will be three months before ordinary carts can use it again.${w.geography?.placeId === 'ostia' ? ' Nobody asks Ostia for men: by its charter it keeps them at home (Livy 27.38).' : ''}`]; }],
  [/ comes of age$/, (w, m, text) => [m.input, greek(w) ? text.replace('He lays aside the boy’s toga.', 'He has sworn the oath of the young men in the gymnasium.') : text]],
  [/^You set out for /, (w, m, text) => [m.input, `${text.split('. ')[0].replace(/^1 days/, 'One day').replace(/^(\d+ days)/, '$1')}. ${standIn(w)}`]],
];
/** Who is there while you are not. */
export function standIn(w) {
  const mine = Object.entries(w.constitution.offices).filter(([, l]) => l.some(h => h.holder === `h${w.settlement.realm.house.head}`)).flatMap(([, l]) => l).filter(h => h.holder !== `h${w.settlement.realm.house.head}`).map(h => w.people.find(p => p.id === h.holder && p.where === 'town')?.name).filter(Boolean);
  return mine.length ? `${mine[0]} does the business until you are back.` : 'What falls due meanwhile is settled without you.';
}
/** The report as a governed town hears it, or null when it is not worth saying. */
export function told(w, title, text) {
  const by = REPORTS.get(title); if (by) return by(w, text);
  for (const [at, say] of PATTERNS) { const m = title.match(at); if (m) return say(w, m, text); }
  return [title, plain(text)];
}

// ── Petitions ──
const WAR = Object.freeze({ 'Second Punic War': 'the war with Hannibal', 'First Punic War': 'the war in Sicily', 'Third Punic War': 'the war in Africa', 'First Illyrian War': 'the war in Illyria', 'Gallic invasion': 'the war with the Gauls', 'Second Macedonian War': 'the war with Philip', 'Third Macedonian War': 'the war with Perseus', 'War with Antiochus': 'the war with Antiochus', 'Third Samnite War': 'the war with the Samnites', 'Istrian War': 'the war in Istria', 'Jugurthine War': 'the war with Jugurtha', 'Cimbric War': 'the war with the Cimbri', 'Social War': 'the war with the allies', 'War of Spartacus': 'the war with Spartacus', 'Slave war of Spartacus': 'the war with Spartacus', 'Civil war': 'the war between the generals', 'War with Pyrrhus': 'the war with Pyrrhus', 'War with Sextus Pompeius': 'the war with Sextus Pompeius' });
/** A war as those who live through it call it: nobody knew in 218 that it was the second of three. */
export const warName = w => WAR[w.living?.war] ?? w.living?.war ?? '';
/** `[title, text, { choice: [label, what comes of it] }]`; a part left out stays as it was. */
const PETITIONS = Object.freeze({
  debt: () => ['A plea from those in debt', 'Twenty of them have come together, because one alone would not have been let in. They owe more than the harvest will bring, and the interest is due before the bread.', { relief: ['Pay part of it for them · 180 coins', 'The lenders have their money and the poor can breathe. Those who lend for a living say that nobody will repay them now.'], defer: ['A contract is a contract', 'It costs the town nothing. They go home and owe what they owed.'] }],
  harvest: () => ['A dry spring, and few reserves', 'The farmers have come in from the fields to ask what the town means to do. The corn is short, and the neighbours’ corn is no better.', { ration: ['Hand out a month’s bread now', 'One measure a head from the public store, once.'], watch: ['Keep the doors shut and wait', 'The store stays as it is. People buy what they can.'] }],
  festival: (w, d) => [d.title, d.text, { fund: [null, 'Three days without work, and meat for everybody. The neighbours send guests.'], postpone: [null, 'The food stays in the store, and the priests make a note of it.'] }],
  woodland: () => ['The near wood is almost gone', 'Every year the woodcutters go further, and the goats eat what grows again behind them. An old man says that there were deer there.', { protect: ['Close half of it for some years', 'Less timber now, and trees for your grandchildren.'], work: ['Let them cut', 'The town needs beams and firewood this winter.'] }],
  crowding: () => ['Three families to a house', 'There is hardly a room left inside the walls. Some would build, if they had the money for a roof.', { credit: ['Help them to build · 120 coins', 'The money goes to those who have a plot on a street.'], wait: ['Let them see to it themselves', 'Those who can will build.'] }],
  levy: (w, d) => [d.title, d.text, { accept: ['Send the men · 200 grain', 'They are away for half a year, and are missed at home.'], refuse: ['Send excuses and a present · 200 coins', 'It has been done before. Rome does not forget it, and neither do the towns that sent theirs.'] }],
  requisition: w => ['The legions need grain', `A commissary has come for grain${w.living?.war ? ` for ${warName(w)}` : ''}. Nobody has to give it. He writes down who did.`, { supply: [null, 'The owners of land are for it, and it will be noticed at Rome.'], plead: ['Say that there is none to spare', 'It stays in the store. He looks at the store and writes something down.'] }],
  tributum: () => ['The tributum is due', 'Every citizen pays by what he declared at the census, so many asses in the thousand. In a good year after a victory it has been known to come back.', { collect: ['Collect it from each', 'A twentieth of what each household has. The poor feel it first.'], treasury: [null, 'The town pays for its citizens. They will like it, and the chest will be empty.'] }],
  contingent: w => ['Pay for our soldiers', `A Latin colony sends its men with a commander and a paymaster of its own. Rome feeds them on the march and in camp; the town pays them. This year it comes to ${Math.ceil(w.population / 3) * (w.settlement.world.arrears ? 2 : 1)} coins${w.settlement.world.arrears ? ', twice the usual, for the year that we fell behind' : ''} (Polybius 6.21, 6.39; Livy 27.9).`, { supply: ['Pay them', 'The paymaster rides behind the last man with the box on his saddle.'], defer: ['Say that the town cannot', yearNow(w) < 209 ? 'Twelve colonies said so in 209, and in 204 they were made to give double.' : 'No colony has tried it yet and got away with it.'] }],
  portent: w => ['A prodigy', `Lightning has struck the temple, and a lamb has been born with two heads. The priests ask whether it should be reported. ${w.geography?.placeId === 'agyrium' ? 'There is an altar of Zeus for such things.' : 'At Rome the senate decides which signs concern the state.'}`, { report: ['Report it to the senate', 'It is taken seriously, and the pontifices say what has to be done.'], expiate: ['See to it here · 40 coins', 'The town’s own priests know a rite for it.'], ignore: ['Let it pass', 'The priests say to one another that the gods have been slighted.'] }],
  'boundary-stones': () => ['Boundary stones moved', null, { arbitrate: [null, 'Men come from Rome, walk the line and set it down in writing. Neither side can complain afterwards.'], concede: ['Let them have the strip', 'They will think well of you. The owners on this side will not.'], insist: ['Put the stones back', 'By daylight, and with witnesses.'] }],
  'people-envoys': (w, d) => [d.title, null, { pay: ['Pay them for a year’s peace', 'The stronger they are, the more it costs.'], refuse: ['Send them home', 'They will be back, and not to talk.'] }],
  players: w => ['Players at the gate', `A troupe of ${['cosa', 'fregellae', 'alba', 'paestum', 'puteoli', 'ostia', 'brundisium'].includes(w.geography?.placeId) ? 'Oscan players offers farces' : 'travelling players offers farces'} for the next market day: masks, a glutton, a hunchback and an old fool.`, {}],
  collegium: w => ['The fullers want a club', 'The fullers and dyers ask leave for an association with a common chest, a feast day and money for burials.', { patron: [null, 'Your name goes up on their board, and you eat with them once a year.'], allow: [null, 'The trades are pleased. In the council somebody says that this is how it begins.'], forbid: [null, 'The council approves, and the trades do not.'] }],
  schoolmaster: w => greek(w) ? ['A teacher without a school', 'A teacher from Catina offers to take the boys for letters and geometry in the gymnasium, if the city finds him a room.', { hire: [null, 'Every citizen’s son may come.'], allow: ['Let him ask for fees', null], away: ['The city has a teacher', 'It has. He is eighty.'] }] : ['A Greek schoolmaster', 'A freedman from Tarentum offers to teach letters and reckoning in the portico, for a fee.', {}],
  marriage: (w, d) => [d.title, d.text.replace('one of the colony’s houses', 'one of your houses'), { gift: [null, 'They will not forget it, and the great houses here are flattered.'], bless: [null, 'It costs nothing, and is worth a little more than that.'], decline: [null, 'They are offended, and so is the girl.'] }],
  'games-abroad': (w, d) => [d.title, d.text.replace('the colony’s young men', 'your young men'), {}],
});
const THREAT = Object.freeze({
  muster: [null, 'Citizens stand guard where the band is expected.'], shelter: ['Bring the country inside', 'Families, herds and seed corn crowd into the town until it is over. There is little left outside to take, and the fields stand idle.'],
  allies: ['Send to a friendly town for men', 'A neighbour that trusts you sends a company. You will owe them the same.'], tribute: ['Buy them off', 'It is cheap today. Everybody will know that the town pays.'],
});
/** What the priests wrote in a year is a note for the reader, not part of what is said at the door. */
const AUTHORS = 'Livy|Polybius|Cicero|Plutarch|Appian|Strabo|Varro|Cato|Pliny|Gellius|Aristoxenus|Athenaeus|Velleius|Diodorus|Caesar|Suetonius|Cassius|Dio|Vergil|Ovid|Festus|Sallust';
const CITED = new RegExp(`\\s*\\(((?:[^()]*\\b(?:${AUTHORS})\\b)[^()]*)\\)`, 'g');
/** Parts a text from the passages it cites: `[what is said, where it is written]`. */
export function sources(text) { const found = [], said = text.replace(CITED, (_, x) => { found.push(x); return ''; }); return [said, upper(found.join('; '))]; }
/** The petition as a governed town puts it. */
export function asked(w, kind, title, text, choices) {
  const p = PETITIONS[kind]?.(w, { title, text }), table = kind === 'threat' ? THREAT : p?.[2] ?? {};
  return [p?.[0] ?? title, p?.[1] ?? plain(text), choices.map(c => { const [label, said] = table[c.id] ?? []; return { ...c, label: label ?? plain(c.label), description: said ?? plain(c.description) }; })];
}
