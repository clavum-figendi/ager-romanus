// What people in the street say, to you, to themselves and to one another. Sayings are quoted from ancient authors and stand with their own
// words and place; everything else is made up, and says so only by standing without a source. What is said depends on the price of wheat, the sky,
// the season, the feast, the war, the vote, the last play and the news that a year is known for. Read from the record and never written to it.
import { keyedRandom } from './kernel.js';
import { FASTI } from './fasti.js';
import { civil, consularYear, NUNDINAE } from './civil-calendar.js';
import { greekCity } from './house.js';
import { feastNow, feastOn } from './feasts.js';
import { foodSummary } from './food-summary.js';
import { lastGames, lastPlay } from './games.js';
import { NATIVE } from './onomastics.js';
import { escapeHTML as e, season } from './view.js';

const ever = () => true, between = (from, to) => c => !c.counterfactual && c.year <= from && c.year >= to, since = year => c => c.year <= year;
const [spring, summer, autumn, winter] = ['Spring', 'Summer', 'Autumn', 'Winter'].map(s => c => c.season === s);

/** `[in English, in its own words, where it stands, when it may be said]`: proverbs at any time, a poet's own line from his year on. */
export const SAYINGS = Object.freeze([
  ['My tunic is nearer to me than my cloak.', 'Tunica propior palliost.', 'Plautus, Trinummus 1154', ever],
  ['Fire lives next door to smoke.', 'Flamma fumo est proxima.', 'Plautus, Curculio 53', ever],
  ['If you want the kernel, crack the nut.', 'Qui e nuce nuculeum esse volt, frangit nucem.', 'Plautus, Curculio 55', ever],
  ['To those who do not know him a man is a wolf.', 'Lupus est homo homini, non homo, quom qualis sit non novit.', 'Plautus, Asinaria 495', ever],
  ['You must spend if you want a profit.', 'Necesse est facere sumptum qui quaerit lucrum.', 'Plautus, Asinaria 218', ever],
  ['One witness with eyes is worth ten with ears.', 'Pluris est oculatus testis unus quam auriti decem.', 'Plautus, Truculentus 489', ever],
  ['Think what a wise beast the little mouse is. It never trusts its life to one hole.', 'Mus pusillus quam sit sapiens bestia, aetatem qui non cubili uni umquam committit suam.', 'Plautus, Truculentus 868–869', ever],
  ['Nobody is wise enough by himself.', 'Nemo solus satis sapit.', 'Plautus, Miles gloriosus 885', ever],
  ['A word is enough to the wise.', 'Dictum sapienti sat est.', 'Plautus, Persa 729', ever],
  ['Speak of the wolf.', 'Lupus in fabula.', 'Terentius, Adelphoe 537', since(160)],
  ['Without Ceres and Liber, Venus is cold.', 'Sine Cerere et Libero friget Venus.', 'Terentius, Eunuchus 732', since(161)],
  ['Fortune helps the brave.', 'Fortes fortuna adiuvat.', 'Terentius, Phormio 203', since(161)],
  ['Old age is an illness by itself.', 'Senectus ipsast morbus.', 'Terentius, Phormio 575', since(161)],
  ['I am a man. Whatever people do concerns me.', 'Homo sum: humani nil a me alienum puto.', 'Terentius, Heautontimorumenos 77', since(163)],
  ['As long as one may live, there is hope.', 'Modo liceat vivere, est spes.', 'Terentius, Heautontimorumenos 981', since(163)],
  ['When things are unsure, one sees who is a sure friend.', 'Amicus certus in re incerta cernitur.', 'Ennius (Cicero, De amicitia 64)', since(185)],
  ['How like us is the ape, that ugliest of beasts.', 'Simia quam similis, turpissima bestia, nobis!', 'Ennius (Cicero, De natura deorum 1.97)', since(185)],
  ['Much may happen between the morsel and the mouth.', 'Inter os atque offam multa intervenire possunt.', 'Cato (Gellius 13.18)', ever],
  ['The master’s face does more good than his back.', 'Frons occipitio prior est.', 'Cato, De agri cultura 4', ever],
  ['Dust in winter and mud in spring: then, boy, you will reap fine wheat.', 'Hiberno pulvere, verno luto, grandia farra, camille, metes.', 'Macrobius, Saturnalia 5.20', c => winter(c) || spring(c)],
  ['The Roman wins by sitting still.', 'Romanus sedendo vincit.', 'Varro, Res rusticae 1.2', since(216)],
  ['You never know what the late evening will bring.', 'Nescis quid vesper serus vehat.', 'Varro (Gellius 13.11)', since(80)],
  ['Bad advice is worst for the man who gives it.', 'Malum consilium consultori pessimum est.', 'Gellius 4.5', ever],
  ['Who does it right will be king, and who does not, will not.', 'Rex erit qui recte faciet; qui non faciet, non erit.', 'Porphyrio ad Horatium, Epistulae 1.1.59', ever],
  ['May the gods destroy the man who first found out the hours!', 'Ut illum di perdant, primus qui horas repperit!', 'Plautus? (Gellius 3.3)', since(210)],
  ['Who gives quickly to a poor man gives twice.', 'Inopi beneficium bis dat qui dat celeriter.', 'Publilius Syrus', since(47)],
  ['Even a single hair has its shadow.', 'Etiam capillus unus habet umbram suam.', 'Publilius Syrus', since(47)],
  ['What we wish we gladly believe.', 'Quae volumus, et credimus libenter.', 'Caesar, De bello civili 2.27', since(48)]
]);

/** The same of people whose tongue is Greek. Two are Epicharmus', whom the Sicilians counted as their own. */
export const GREEK_SAYINGS = Object.freeze([
  ['Hand washes hand.', 'Χεὶρ χεῖρα νίπτει.', 'Ἐπίχαρμος', ever],
  ['Keep sober, and remember to distrust: these are the joints of the mind.', 'Νᾶφε καὶ μέμνασ’ ἀπιστεῖν· ἄρθρα ταῦτα τᾶν φρενῶν.', 'Ἐπίχαρμος (Cicero, Ad Atticum 1.19)', ever],
  ['There is a long way from the cup to the edge of the lip.', 'Πολλὰ μεταξὺ πέλει κύλικος καὶ χείλεος ἄκρου.', 'Gellius 13.18', ever],
  ['One swallow does not make a spring.', 'Μία χελιδὼν ἔαρ οὐ ποιεῖ.', 'Ἀριστοτέλης, Ἠθικὰ Νικομάχεια 1098a', ever],
  ['An ass, listening to the lyre.', 'Ὄνος λύρας.', 'Μένανδρος', ever],
  ['Owls to Athens.', 'Γλαῦκ’ εἰς Ἀθήνας.', 'Cicero, Ad familiares 6.3', ever],
  ['Let the die be thrown.', 'Ἀνερρίφθω κύβος.', 'Μένανδρος', ever],
  ['Wine and truth.', 'Οἶνος καὶ ἀλάθεα.', 'Ἀλκαῖος', ever]
]);

/** `[when, who (m, f or either), line, what fills its places]`. A line for the hour outweighs the talk of any day. */
export const REMARKS = Object.freeze([
  // Local voices are invented. For the slings and the pigment trade see Strabo 3.5.1 and 12.2.10.
  [c => c.place === 'palma', '', 'My son has three slings. I have one pot left.'],
  [c => c.place === 'corinth', '', 'A sailor asked me which way to the sea. I asked him which sea.'],
  [c => c.place === 'aquileia', '', 'I rubbed the amber on my sleeve. It picked up every shred of wool.'],
  [c => c.place === 'cosa', '', 'They pay us by the jar. Nobody pays us for the climb up from the lagoon.'],
  [c => c.place === 'lugdunum', '', 'At dawn the two rivers are different colours. You can see the seam from up here.'],
  [c => c.place === 'muranum', '', 'I know whose flock is coming through the pass. One of his bells is cracked.'],
  [c => c.place === 'carteia', '', 'The wind has turned. Now the whole bay knows what the dyers are boiling.'],
  [c => c.place === 'equestris', '', 'When the lake is still I can count the snowy peaks twice.'],
  [c => c.place === 'paestum', '', 'The old temple casts a fine shadow. The goats know to the hour where it falls.'],
  [c => c.place === 'placentia', '', 'The ferryman takes a coin for me and another for the pig. The pig can swim.'],
  [c => c.place === 'agyrium', '', 'The tithe collector has two measures. You can guess which one he brings to the threshing floor.'],
  [c => c.place === 'sinope', '', 'The red earth gets into everything. Even the bread bears the mark of Sinope.'],
  [c => c.price > 125, '', 'Wheat costs more than it did at the last market. It is the same wheat.'],
  [c => c.price > 125, '', 'I buy by the handful now, and he looks at the hand.'],
  [c => c.price < 82, 'f', 'Wheat is so cheap that my husband has begun to eat.'],
  [c => c.price < 82, 'm', 'With wheat at this price I ought to have sown turnips.'],
  [c => c.hungry, '', 'There was porridge yesterday. Today there is the pot.'],
  [c => c.hungry, '', 'My children ask what smells so good. It is next door.'],
  [c => c.sick, '', 'Three doors in our street have cypress on them. I walk on the other side.'],
  [c => c.sick, '', 'They say that it comes with the wind. We have shut the window, and now we cannot breathe.'],
  [c => c.fire, '', 'I smell smoke. Everybody says that it is somebody’s dinner.'],
  [c => c.danger, 'm', 'My spear hung over the door for eleven years. I have taken it down, and there is a mark on the wall.'],
  [c => c.danger, '', 'If they come, I know a cellar. Do not tell the others.'],
  [c => c.vote, 'm', 'Four men have learnt my name this month.'],
  [c => c.vote, 'm', 'He shook my hand and asked after my sons. I have daughters.'],
  [c => c.feast, '', 'Nobody works today. I have never been so tired.'],
  [c => c.feast, 'm', 'My wife has hung the garland where everybody hits his head on it.'],
  [c => c.coming, '', 'We are keeping the good wine for {0}. I look at it now and then.', c => [c.coming]],
  [c => c.market, 'm', 'I came in with nine hens and I have sold ten. One was not mine.'],
  [c => c.market, '', 'It is market day. My feet knew it before I did.'],
  [c => c.sky === 'rain', '', 'This rain is good for the beans. I am not a bean.'],
  [c => c.sky === 'rain', '', 'The roof leaks in one place only. The bed is there.'],
  [c => c.sky === 'storm', '', 'That one was close. I have promised Jupiter a cake, a small one.'],
  [c => summer(c) && c.sky !== 'rain', '', 'My dog has found the only shade in the street, and I have found my dog.'],
  [summer, 'm', 'There is chaff in my tunic, in my bread and in my sleep.'],
  [winter, '', 'At night we take the goat in with us. It complains of the smell.'],
  [spring, 'm', 'Everything is coming up, even what I sowed.'],
  [autumn, 'm', 'My legs are red to the knee. It is only the vintage.'],
  [c => c.night, '', 'Who walks about at this hour? Only thieves, and you, and me.'],
  [c => c.at === 'site', 'm', 'They want it straight and they want it by the Kalends. I told them to choose.'],
  [c => c.at === 'site', 'm', 'The foreman measures everything twice. Then he measures me.'],
  [c => c.at === 'temple', '', 'I asked the god for a sign. A pigeon gave me one.'],
  [c => c.at === 'harbour', '', 'He says that it was caught this morning. He does not say which morning.'],
  [c => c.at === 'tavern', 'm', 'They water the wine there. The water is excellent.'],
  [c => c.at === 'smithy', '', 'Since the smith moved in we never quarrel at home. We cannot hear.'],
  [c => c.at === 'well', 'f', 'At the well one hears everything, and some of it has happened.'],
  [between(215, 196), 'm', 'I was at Cannae. I was there for as short a time as I could.'],
  [between(195, 172), 'm', 'I was in Greece with Flamininus. They thanked us for their freedom for a whole afternoon.'],
  [between(167, 150), 'm', 'I saw King Perseus walk in the triumph. He looked like a man who has lost his sandals.'],
  [between(145, 122), 'm', 'My father was at Carthage. He brought home a door.'],
  [between(104, 92), 'm', 'Marius took men without land. These boots are from him, and so is the limp.'],
  [between(73, 73), '', 'They say that slaves have got out at Capua, with knives from the kitchen.'],
  [between(47, 41), 'm', 'I was at Pharsalus. We were told to go for their faces, and we did.'],
  [c => c.consuls, '', 'This jar is from the year of {0} and {1}. You will taste it.', c => c.consuls],
  [c => c.consuls, '', 'I was married when {0} and {1} were consuls. It was a bad year for beans, too.', c => c.consuls],
  [c => c.line, '', 'Since the play my boy says “{0}” to the goat.', c => [c.line]],
  [c => c.races, 'm', 'I lost a cloak on the reds. My wife has noticed the cloak.'],
  [c => c.neighbour, '', 'I met a man from {0}. They really do talk like that.', c => [c.neighbour]],
  [ever, '', 'We have enough. One should not say so aloud.'],
  [ever, '', 'My neighbour and I share a wall. We do not share an opinion about it.'],
  [ever, 'm', 'I was told to wait here. That was before the Nones.'],
  [ever, '', 'He owes me six asses. When he sees me he admires the temple.'],
  [ever, '', 'My daughter wants to marry a cloth-seller. He is very well dressed.'],
  [ever, '', 'I have two sons. One works, and the other can tell you why not.'],
  [ever, '', 'I dreamt of fish. My aunt says that it means money. We had fish.'],
  [ever, '', 'There is nothing wrong with this town. It is the people in it.'],
  [ever, 'm', 'Somebody has scratched my name on the wall. He writes it better than I do.'],
  [ever, 'm', 'The mule knows the way home. I follow it.'],
  [ever, '', 'A weasel ran across the road before me with a mouse in its mouth. I shall buy something before the luck goes.']
]);

const T = (when, who, lines, source = null, fill = null) => ({ when, who, lines, source, fill });
/** What two people say to one another. `who`: `mm`, `ff`, or either; the first line is the first speaker's. A source stands with what an ancient author tells. */
export const EXCHANGES = Object.freeze([
  T(ever, 'mm', ['How goes it?', 'It stands, as you see.'], 'Plautus, Pseudolus 457'),
  T(ever, '', ['What is there to eat?', 'Porridge.', 'And tomorrow?', 'What is left of the porridge.']),
  T(ever, 'mm', ['What is good farming?', 'Good ploughing.', 'And after that?', 'Ploughing.', 'And after that?', 'Dung.'], 'Cato, De agri cultura 61'),
  T(between(219, 160), '', ['At Rome they have a Greek who cuts people open, and the city pays him.', 'Do they get better?', 'They call him the Butcher.'], 'Plinius, Naturalis historia 29.12–13'),
  T(between(262, 164), '', ['There is a sundial at Rome now. It came from Catina, with the booty.', 'And what hour does it tell?', 'The hour at Catina.'], 'Plinius, Naturalis historia 7.214'),
  T(between(192, 188), '', ['An ox has spoken at Rome.', 'What did it say?', '“Rome, look out for yourself.”', 'And what did they do?', 'They feed it at public cost.'], 'Livius 35.21'),
  T(between(218, 214), '', ['In the cattle market an ox climbed the stairs to the third floor and threw itself down.', 'Why?', 'The people who live there were shouting.'], 'Livius 21.62'),
  T(between(279, 200), '', ['My grandfather saw the Lucanian cows.', 'What is there to see in a cow?', 'These had a hand on the face, and men on the back.'], 'Varro, De lingua Latina 7.39'),
  T(between(211, 180), 'ff', ['Hannibal is at the gates. Eat your beans.', 'You said that yesterday.', 'Yesterday he was farther off.']),
  T(ever, '', ['He put my shoulder back with a split reed and a song.', 'What song?', '“Huat haut haut istasis tarsis ardannabou dannaustra.”', 'And the shoulder?', 'It hurts less when he stops.'], 'Cato, De agri cultura 160'),
  T(ever, 'mm', ['If you mean to drink all evening, eat raw cabbage first, with vinegar.', 'And afterwards?', 'More cabbage.', 'And when does one drink?'], 'Cato, De agri cultura 156'),
  T(between(54, 41), '', ['A man on the quay at Brundisium was crying figs from Caunus: “Cauneas!”', 'And what of it?', 'Crassus ought to have heard “Cave ne eas”, do not go.', 'He went.'], 'Cicero, De divinatione 2.84'),
  T(between(45, 43), 'mm', ['The Lyre rises tomorrow.', 'Yes, by decree.'], 'Plutarchus, Caesar 59'),
  T(between(299, 240), 'mm', ['Barbers have come over from Sicily.', 'What do they do?', 'They take off your face and give you a boy’s.'], 'Varro, Res rusticae 2.11'),
  T(between(211, 196), '', ['What is this?', 'The new silver. It is worth ten of the others.', 'Then give me ten of the others.']),
  T(c => c.vote && c.year <= 130, 'mm', ['He greeted me by my name.', 'He has a slave who whispers it to him.', 'Then I shall vote for the slave.']),
  T(ever, 'ff', ['She has a new bracelet.', 'From her husband?', 'He is asking, too.']),
  T(ever, '', ['Is it fresh?', 'It was talking a moment ago.', 'And what did it say?', 'That it was not fresh.']),
  T(ever, '', ['Your fig tree hangs over my wall.', 'It likes you.', 'It drops figs.', 'You see.']),
  T(ever, '', ['Whose goat is that?', 'Which goat?', 'The one with your cabbage in its mouth.', 'I do not know it.']),
  T(ever, 'mm', ['I said that I should pay at the Saturnalia.', 'That was the Saturnalia before last.', 'I did not say which.']),
  T(c => c.sky !== 'rain' && c.sky !== 'storm', '', ['It is going to rain.', 'How do you know?', 'I have washed my cloak.']),
  T(c => c.at === 'site', 'mm', ['Is that straight?', 'From here it is.', 'And from over there?', 'Do not go over there.']),
  T(ever, '', ['What did the priest say?', 'That the liver was excellent.', 'And your brother?', 'No better. But there was nothing wrong with the sheep.']),
  T(since(170), '', ['Is your master at home?', 'He says that he is not.'], 'Cicero, De oratore 2.276'),
  T(between(206, 133), 'mm', ['How was Spain?', 'Hot, and they throw things.']),
  T(ever, '', ['They carried her over the threshold.', 'So that she should not stumble.', 'He stumbled.']),
  T(c => c.feastName === 'the Saturnalia', '', ['Today I give the orders.', 'And what do you order?', 'That you go on cooking. You do it better.']),
  T(c => c.year <= 120, 'mm', ['Who won the election?', 'Both of them.', 'And who lost it?', 'Whoever lent them the money.']),
  T(ever, 'ff', ['What did you promise the goddess?', 'A pig, if he came home.', 'And now he is home.', 'Yes. I am looking at the pig.']),
  T(c => c.native, '', ['What did he say?', 'I do not know. He said it twice.']),
  T(c => c.nowConsuls, 'mm', ['Who are the consuls this year?', 'They say {0} and {1}.', 'Do they know about us?', 'They know about our sons.'], null, c => c.nowConsuls),
  T(ever, 'ff', ['How much have you spun today?', 'As far as the door and back.', 'And your sister?', 'She has got as far as the neighbour’s son.'])
]);

const fill = (text, parts) => text.replace(/\{(\d)\}/g, (_, i) => parts[i]);
const HARBOUR = new Set(['harbor', 'landing', 'fishery', 'shipyard', 'garum', 'emporium', 'saltworks']), SHRINE = new Set(['temple', 'capitolium', 'shrine', 'compitum', 'necropolis']), DRINK = new Set(['tavern', 'winepress']), IRON = new Set(['smithy', 'foundry', 'armoury']), WATER = new Set(['well', 'fountain', 'cistern']);
/** Where a figure stands or is going, as far as it matters to what he says. */
export const placeKind = b => !b ? null : b.progress < 100 ? 'site' : HARBOUR.has(b.type) ? 'harbour' : SHRINE.has(b.type) ? 'temple' : DRINK.has(b.type) ? 'tavern' : IRON.has(b.type) ? 'smithy' : WATER.has(b.type) ? 'well' : null;
/** What the town talks about on a day: `sky` and `night` come from the picture. */
export function talkOf(w, { sky = 'fair', night = false } = {}) {
  const year = consularYear(civil(w.day, w.startYearBCE)), greek = greekCity(w), today = feastNow(w)?.name ?? null, next = [1, 2, 3, 4, 5, 6, 7, 8].map(n => feastOn(w, w.day + n)?.name).find(Boolean) ?? null, play = lastPlay(w), games = lastGames(w), office = w.society?.offices?.find(o => o.id === w.society.primaryOffice);
  const names = y => w.historyMode === 'counterfactual' || greek ? null : FASTI[y]?.slice(0, 2).map(n => n.replace(/ [IVX]+$/, '')), recorded = names(year), before = names(year + 6);
  return {
    year, greek, place: w.geography?.placeId, counterfactual: w.historyMode === 'counterfactual', season: season(w.day), sky, night, price: w.price ?? 100, hungry: !!w.cohorts?.length && foodSummary(w) < 92, sick: !!w.settlement?.world?.epidemic, fire: !!w.fires?.length, danger: !!w.settlement?.world?.threats?.length, vote: !!office && office.nextElection >= w.day && office.nextElection - w.day < 24,
    feast: !!today || w.festivalUntil > w.day, feastName: today, coming: today ? null : next, market: w.day % NUNDINAE === 0, line: play && w.day - play.day < 60 ? play.play.moments.find(m => m[4])[4][0].split(/(?<=[.!?—]) /)[0].replace(/[—.]$/, '').trim() : null,
    races: games?.command.show === 'circus' && w.day - games.day < 60, consuls: before?.length === 2 ? before : null, nowConsuls: recorded?.length === 2 ? recorded : null, neighbour: w.neighbors?.length ? w.neighbors[Math.floor(w.day / 30) % w.neighbors.length].name : null, native: greek ? null : NATIVE[w.geography?.placeId] ?? null
  };
}
const known = new WeakMap();
/** The same, worked out once a day. */
export function talkToday(w, { sky = 'fair', night = false } = {}) { const key = `${w.day}/${w.journal?.length}/${sky}/${night}`, had = known.get(w.map); if (had?.key === key) return had.talk; const talk = talkOf(w, { sky, night }); known.set(w.map, { key, talk }); return talk; }
/** What somebody said, for the page: a saying with its own words and its place. */
export const saying = ({ text, own, source, greek }) => `<p>${e(text)}</p>${own ? `<small lang="${greek ? 'grc' : 'la'}" translate="no">${e(own)}</small><cite translate="no">${e(source)}</cite>` : ''}`;
/** What a man or woman says when stopped for the `nth` time: `{ text, own?, source?, greek? }`, a saying with its own words and place. The same person says the same on the same day. */
export function remark(w, talk, { id = 0, woman = false, at = null, tongue = null, nth = 0 } = {}) {
  const c = { ...talk, at }, sex = woman ? 'f' : 'm', fits = REMARKS.filter(([when, who]) => (!who || who === sex) && when(c)), old = tongue === 'greek' ? GREEK_SAYINGS : SAYINGS.filter(s => s[3](c));
  // What is going on counts three times; a saying comes about once in four.
  const draw = (key, n) => keyedRandom(w.seed, w.geography?.placeId ?? '', 'street-talk', key, id, w.day, nth) % n;
  if (draw('kind', 4) === 0) { const [text, own, source] = old[draw('saying', old.length)]; return { text, own, source, greek: tongue === 'greek' }; }
  const pool = fits.flatMap(r => r[0] === ever ? [r] : [r, r, r]), [, , line, parts] = pool[draw('line', pool.length)]; return { text: parts ? fill(line, parts(c)) : line };
}
/** What two people are heard to say: `{ lines, source }`, the first line the first speaker's; `key` tells one meeting from another. */
export function exchange(w, talk, { women = [false, false], at = null, key = 0 } = {}) {
  const draw = (word, n) => keyedRandom(w.seed, w.geography?.placeId ?? '', word, w.day, key) % n;
  const c = { ...talk, at }, pair = women.map(x => x ? 'f' : 'm').join(''), fits = EXCHANGES.filter(x => (!x.who || x.who === pair) && x.when(c)), now = fits.filter(x => x.when !== ever), pool = now.length && draw('overheard-now', 2) ? now : fits, x = pool[draw('overheard', pool.length)]; return { lines: x.fill ? x.lines.map(l => fill(l, x.fill(c))) : [...x.lines], source: x.source };
}
/** Every text above, for the translators and the tests. */
export const everyLine = () => [...SAYINGS.map(s => s[0]), ...GREEK_SAYINGS.map(s => s[0]), ...REMARKS.map(r => r[2]), ...EXCHANGES.flatMap(x => x.lines)];
