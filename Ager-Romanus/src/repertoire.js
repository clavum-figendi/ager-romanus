// What the players give: plays that were really on the stages of the Republic, each from the year in which it could first be seen,
// with a line or two of its own in Latin or Greek. The lines are quoted from the ancient texts and turned into English here; where
// only scraps of a play are left, its note says that the rest is made up. Among them stand two of the troubles that the ancients
// tell of: the audience that ran off to a rope-walker in the middle of Terence, and the drunken actor who slept through his ghost.
//
// `turnOf` decides how the afternoon went from the seed, the day and the play. It is worth a little either way (games.js).
import { keyedRandom } from './kernel.js';

/** The players' clothes: a shape of dress and the colours of tunic, mantle and hair. Red hair is the clever slave's (Terence, Phormio 51; Plautus, Pseudolus 1218), yellow the girl's. */
const DRESS = Object.freeze({
  slave: ['tunica', ['#b08a3a', '#ffffff', '#b0431f']], old: ['senex', ['#cbbf9f', '#a65f3e', '#d8d2c4']], father: ['himation', ['#e0d6bd', '#8a5a3a', '#cfc8ba']], youth: ['himation', ['#e6dcc4', '#7a3148', '#2a1c14']], girl: ['chiton', ['#d9b24a', '#e2c46a', '#3d281a']], wife: ['palla', ['#c9b48a', '#7a3f5c', '#1c1512']],
  soldier: ['miles', ['#b5412c', '#d8a13d', '#1c1512']], sponger: ['himation', ['#6b5f50', '#4a4238', '#5a3c24']], cook: ['baiulus', ['#d8ccb0', '#ffffff', '#4a3020']], piper: ['tunica', ['#c8a23c', '#ffffff', '#1c1512']], punic: ['punicus', ['#b5653a', '#7a2f3a', '#2a1c14']], citizen: ['toga', ['#d8cdb2', '#e6dfca', '#2a1c14']],
  king: ['himation', ['#5d2430', '#7a2c40', '#c9c2b4']], prince: ['hastatus', ['#8e2f24', '#c9862f', '#2a1c14']], queen: ['palla', ['#3c4a5c', '#2f3a4c', '#1c1512']], mourner: ['palla', ['#4a4640', '#2a2724', '#1c1512']], ghost: ['palla', ['#e6e2d8', '#eceae2', '#d8d2c4']], herald: ['paenula', ['#8a7d66', '#6d5a3e', '#3d281a']], brute: ['bellator', ['#5a4632', '#7a5a34', '#1c1512']], nurse: ['corbularia', ['#7d6f5a', '#5f5444', '#cfc8ba']]
});
const dressed = list => list.split(' ').map(k => DRESS[k]);
const play = (id, kind, genre, title, english, author, since, when, cast, note, moments, more = {}) => ({ id, kind, genre, title, english, author, since, when, cast: dressed(cast), note, moments, turns: {}, greek: false, ...more });
const P = 'Fabula palliata', C = 'Fabula cothurnata';

/** Each moment: what is seen, what each player does, where the eye is, how households, council and priests take it, and a line: `[as spoken, in English, where it stands]`, the place in the Latin or Greek form that every reader can look up. */
export const REPERTOIRE = Object.freeze([
  play('gladiolus', 'comedy', P, 'Gladiolus', 'The Little Sword', 'Livius Andronicus', 240, 'after 240', 'soldier slave old', 'Livius Andronicus put the first Latin play on a stage at Rome in the games of 240 BCE (Cicero, Brutus 72). Of this one only the title and a line or two are left. What happens round the line is made up, after the comedies that survive.', [
    ['Hardly anybody in the square has seen a play in Latin before. Some think that the old man with the stick is really angry.', ['stand', 'listen', 'fist'], 'stage', [.3, .1, 0]],
    ['A soldier is home from the wars and scratches himself from top to toe. The slave keeps well away from him.', ['scorn', 'contentio', 'listen'], 'players', [.8, .3, .1], ['Pulicesne an cimices an pedes? Responde mihi.', 'Are they fleas, or bugs, or lice? Answer me that.', 'Livius Andronicus, Gladiolus (Festus 230 L)']],
    ['A little sword from a child’s cradle is held up, and the old man knows whose daughter the girl is. The back rows climb on the benches to see it.', ['stand', 'cheer', 'acclaim'], 'crowd', [.9, .5, .4]]
  ]),
  play('tarentilla', 'comedy', P, 'Tarentilla', 'The Girl from Tarentum', 'Naevius', 235, 'after 235', 'girl father slave', 'Naevius had his first plays at Rome in 235 BCE (Gellius 17.21). The story is put together from the scraps that grammarians quote. Isidore gives the first line to Ennius, and editors give it to this play.', [
    ['Two fathers have come to Tarentum to see how their sons are getting on. They find the money gone, and a girl who plays the pipe.', ['sermo', 'fist', 'listen'], 'stage', [.4, .1, 0]],
    ['She sits among the guests and has something for each of them.', ['amplificatio', 'listen', 'stand'], 'players', [.8, .4, -.1], ['Quasi pila in choro ludens datatim dat se et communem facit.', 'Like a ball in a ring of players she goes from hand to hand, and is everybody’s.', 'Naevius, Tarentilla (Isidorus, Origines 1.26)']],
    ['The fathers are angry for as long as it takes them to sit down beside her. The slave turns to the benches.', ['clap', 'sermo', 'contentio'], 'crowd', [1, .1, .2], ['Quae ego in theatro hic meis probavi plausibus, ea non audere quemquam regem rumpere.', 'What I have made good here in the theatre with my applause no king would dare to undo.', 'Naevius, Tarentilla (Charisius 216 K)']]
  ]),
  play('miles', 'comedy', P, 'Miles gloriosus', 'The Boastful Soldier', 'Plautus', 205, 'about 205', 'soldier sponger girl', 'Plautus worked for magistrates like you, who bought the play for the day. This is among his oldest: a line in it is thought to pity Naevius in prison (Plautus, The Braggart Soldier 211).', [
    ['A soldier with a crest like a cock comes out and has his shield polished.', ['contentio', 'listen', 'stand'], 'stage', [.6, .3, .1], ['Curate ut splendor meo sit clupeo clarior quam solis radii esse olim quom sudumst solent.', 'See that my shield shines brighter than the sun on a cloudless day.', 'Plautus, Miles gloriosus 1–2']],
    ['The sponger who dines with him keeps the count of the men he has killed: so many in Cilicia, so many Macedonians, and all in one day. The soldier asks for the sum.', ['amplificatio', 'sermo', 'listen'], 'players', [.9, .5, .3], ['Quanta istaec hominum summast? — Septem milia.', '“What does that come to?” “Seven thousand.”', 'Plautus, Miles gloriosus 46']],
    ['There is a hole in the neighbour’s wall, and through the hole goes the girl. In the last act the soldier lies on his back and begs. The back rows have known men like him, and served under some.', ['fallen', 'scorn', 'cheer'], 'crowd', [1, .6, .5]]
  ]),
  play('stichus', 'comedy', P, 'Stichus', 'Stichus', 'Plautus', 200, 'the Plebeian Games of 200', 'sponger slave piper', 'The notice of its first day is preserved: at Rome, in the Plebeian Games of 200 BCE, after a Greek play by Menander.', [
    ['Two sisters will not give up husbands who have been at sea for three years. Their father thinks that they should.', ['stand', 'listen', 'stand'], 'stage', [.2, .3, .3]],
    ['The sponger has not dined for days. He puts himself up for auction, jokes and all.', ['contentio', 'scorn', 'listen'], 'players', [.9, .4, .1], ['Logos ridiculos vendo. Age licemini. Quis cena poscit? Ecqui poscit prandio?', 'Funny sayings for sale! Make your bids. Who offers a dinner? Does anybody offer a lunch?', 'Plautus, Stichus 221–222']],
    ['The ships are in. The slaves have a jar and a night to themselves, and the piper is given a cup between two tunes, in front of everybody.', ['clap', 'cheer', 'acclaim'], 'crowd', [1, .5, .4]]
  ]),
  play('pseudolus', 'comedy', P, 'Pseudolus', 'Pseudolus', 'Plautus', 191, 'the games of the Great Mother in 191', 'slave youth father', 'It was given at Rome in April 191 BCE, when the temple of the Great Mother was dedicated. Cicero says that Plautus was fond of it in his old age (Cicero, On Old Age 50).', [
    ['The young master has lost his girl to a man with money, and has a letter from her that he cannot read for tears. His slave has a look at the writing.', ['sermo', 'scorn', 'stand'], 'stage', [.7, .3, .1], ['An, opsecro hercle, habent quas gallinae manus? Nam has quidem gallina scripsit.', 'Good heavens, have hens got hands? For a hen wrote this.', 'Plautus, Pseudolus 29–30']],
    ['He must find twenty minae by tonight. He has nothing, and tells the whole square that he will.', ['amplificatio', 'listen', 'scorn'], 'players', [.8, .3, .2], ['Quasi poeta, tabulas quom cepit sibi, quaerit quod nusquam gentiumst, reperit tamen.', 'Like a poet with his tablets, who looks for what is nowhere in the world, and finds it.', 'Plautus, Pseudolus 401–403']],
    ['By the last act he is garlanded and drunk and belches in his master’s face, and the master has to carry the money.', ['cheer', 'clap', 'fist'], 'crowd', [1, .4, .4]]
  ]),
  play('aulularia', 'comedy', P, 'Aulularia', 'The Pot of Gold', 'Plautus', 190, 'about 190', 'old nurse slave', 'The year is not known, and the last pages of the play are lost.', [
    ['An old man has found a pot of gold under his hearth. He beats the housekeeper out of doors, in case she looks at it.', ['fist', 'run', 'listen'], 'stage', [.6, .2, .1]],
    ['The pot has gone. He runs on from one side, and then from the other.', ['run', 'stand', 'stand'], 'players', [.9, .5, .3], ['Perii, interii, occidi. Quo curram? Quo non curram? Tene, tene! Quem? Quis?', 'I’m dead, I’m done for, I’m killed. Where shall I run? Where shan’t I run? Stop him, stop him! Stop whom? Who?', 'Plautus, Aulularia 713']],
    ['He comes down to the edge of the boards and looks along the benches, one man at a time.', ['contentio', 'listen', 'scorn'], 'crowd', [1, .6, .5], ['Quid ridetis? Novi omnes, scio fures esse hic complures.', 'What are you laughing at? I know you all. I know that there are plenty of thieves here.', 'Plautus, Aulularia 718']]
  ]),
  play('menaechmi', 'comedy', P, 'Menaechmi', 'The Two Menaechmuses', 'Plautus', 189, 'about 190', 'sponger youth youth', 'The year is not known. Shakespeare had his twins from here.', [
    ['A sponger comes on, and tells the benches his name.', ['sermo', 'stand', 'stand'], 'stage', [.7, .4, .2], ['Iuventus nomen fecit Peniculo mihi, ideo quia mensam, quando edo, detergeo.', 'The young men call me Sponge, because when I eat I wipe the table clean.', 'Plautus, Menaechmi 77–78']],
    ['A man steps off a ship, and a whole strange town calls him by his name. He is given a dinner, a mantle and a girl, and then a scolding by somebody’s wife.', ['listen', 'amplificatio', 'walk'], 'players', [.8, .4, .3]],
    ['The brothers stand side by side at last. The slave looks from one to the other, and back.', ['contentio', 'acclaim', 'acclaim'], 'crowd', [1, .7, .6], ['Neque aqua aquae nec lacte est lactis, crede mi, usquam similius.', 'Water is not more like water, believe me, nor milk like milk.', 'Plautus, Menaechmi 1089']]
  ]),
  play('poenulus', 'comedy', P, 'Poenulus', 'The Little Carthaginian', 'Plautus', 188, 'about 190', 'punic slave girl', 'Plautus gives a Carthaginian ten lines of his own language, the only Punic speech in Latin literature. A second hand wrote them down differently, and both versions have come to us.', [
    ['The prologue wants quiet, and has a word for the nurses.', ['stand', 'contentio', 'stand'], 'stage', [.4, .3, .2], ['Nutrices pueros infantis minutulos domi ut procurent.', 'Nurses are to mind their tiny babies at home.', 'Plautus, Poenulus 28–29']],
    ['An old man from Carthage comes on, with porters who have rings in their ears, and prays in his own tongue. Nobody has ever heard that from a stage.', ['amplificatio', 'listen', 'stand'], 'players', [.2, .5, .6], ['Yth alonim ualonuth sicorathi symacom syth.', 'The gods and goddesses of this city I worship.', 'Plautus, Poenulus 930, 950']],
    ['A slave offers to interpret, and gets every word of it wrong. The men who served in Africa laugh first. Then the old man finds his two stolen daughters, and is not funny any more.', ['acclaim', 'scorn', 'listen'], 'crowd', [.9, .7, .6]]
  ]),
  play('plocium', 'comedy', P, 'Plocium', 'The Necklace', 'Caecilius Statius', 179, 'about 180', 'father wife old', 'Caecilius was an Insubrian Gaul who had come to Rome as a slave. Gellius laid this play beside Menander’s Greek and copied out passages of both (Gellius 2.23), and that is why we have them.', [
    ['A man has sold a pretty maid because his rich wife told him to. He explains to the benches how it was done.', ['sermo', 'stand', 'listen'], 'stage', [.7, .5, .2], ['Ita plorando, orando, instando atque obiurgando me obtudit.', 'With weeping and begging and pressing and scolding she has beaten me down.', 'Caecilius, Plocium (Gellius 2.23)']],
    ['His neighbour asks whether she is always like that. There is a long look at the second door.', ['listen', 'fist', 'sermo'], 'players', [.8, .6, .2]],
    ['An old man remembers his own marriage, and how it got better.', ['clap', 'scorn', 'contentio'], 'crowd', [1, .7, .3], ['Placere occepit graviter, postquam emortuast.', 'She began to please me mightily, once she was dead.', 'Caecilius, Plocium (Nonius 314)']]
  ]),
  play('andria', 'comedy', P, 'Andria', 'The Girl from Andros', 'Terence', 166, 'the games of the Great Mother in 166', 'father slave youth', 'It was the first play of a young freedman from Africa, given at Rome in April 166 BCE.', [
    ['An old man tells his freedman how well his son gets on with everybody. The freedman has a rule for that.', ['sermo', 'contentio', 'stand'], 'stage', [.5, .6, .2], ['Obsequium amicos, veritas odium parit.', 'Agreeing makes friends. The truth makes enemies.', 'Terentius, Andria 68']],
    ['Then he tells how he followed a funeral, and saw his son pull a girl back from the pyre, and understood.', ['amplificatio', 'listen', 'stand'], 'players', [.2, .5, .4], ['Hinc illae lacrumae.', 'So that was what the tears were for.', 'Terentius, Andria 126']],
    ['A child is born behind the second door, the slave is carried off in chains, and a man lands from Andros who knows whose daughter the girl is. It ends with two weddings, and both of them are indoors.', ['acclaim', 'fist', 'cheer'], 'crowd', [.7, .8, .6]]
  ]),
  play('hecyra', 'comedy', P, 'Hecyra', 'The Mother-in-Law', 'Terence', 165, 'the games of the Great Mother in 165', 'old wife youth', 'It was put on at Rome in 165 BCE and nobody heard it, again in 160 and the same happened, and a third time that year, when it was played to the end. Terence tells the story in his prologues.', [
    ['The leader of the troupe comes out himself, an old man, and asks for silence. The last time he tried this play there was a rope-walker.', ['sermo', 'stand', 'stand'], 'stage', [0, .5, .3], ['Ita populus studio stupidus in funambulo animum occuparat.', 'The people were struck silly, and had set their hearts on a rope-walker.', 'Terentius, Hecyra 4–5']],
    ['The time after that, it was worse.', ['contentio', 'listen', 'listen'], 'players', [.1, .4, .2], ['Datum iri gladiatores, populus convolat, tumultuantur, clamant, pugnant de loco.', 'Word comes of gladiators: in rush the people, they shove, they shout, they fight for places.', 'Terentius, Hecyra 40–41']],
    ['A young wife has gone back to her mother, and everybody blames the mother-in-law. She is a good woman, and that is the plot. It is very quiet.', ['listen', 'sermo', 'stand'], 'crowd', [-.1, .6, .4]]
  ], { turns: { ropewalker: 12, quiet: 5 } }),
  play('phormio', 'comedy', P, 'Phormio', 'Phormio', 'Terence', 161, 'the Roman Games of 161', 'sponger father youth', 'It was given at Rome in September 161 BCE, after a Greek play by Apollodorus.', [
    ['Two cousins have married while their fathers were at sea, and a sponger who has a law for everything arranged it.', ['contentio', 'fist', 'listen'], 'stage', [.5, .4, .1]],
    ['The old man calls in three friends to advise him. One says yes, one says no, and one must think about it.', ['scorn', 'listen', 'sermo'], 'players', [.8, .9, .3], ['Quot homines, tot sententiae.', 'As many opinions as there are men.', 'Terentius, Phormio 454']],
    ['The young man can neither keep the girl nor let her go.', ['clap', 'stand', 'amplificatio'], 'crowd', [.8, .6, .4], ['Auribus teneo lupum.', 'I have a wolf by the ears.', 'Terentius, Phormio 506']]
  ]),
  play('adelphoe', 'comedy', P, 'Adelphoe', 'The Brothers', 'Terence', 160, 'the funeral games of Aemilius Paullus in 160', 'father old youth', 'Aemilius Paullus had beaten the king of Macedon. His sons gave this play at his funeral games.', [
    ['Two brothers have brought up two boys, one in the country with a stick, one in town with an open purse. The easy one explains the other.', ['sermo', 'fist', 'stand'], 'stage', [.4, .6, .3], ['Homine imperito numquam quicquam iniustiust, qui nisi quod ipse fecit nil rectum putat.', 'Nobody is so unjust as a man who knows little, and thinks nothing right but what he does himself.', 'Terentius, Adelphoe 98–99']],
    ['The country boy turns out to be as bad as the other, and at his uncle’s expense. The uncle is not put out.', ['contentio', 'scorn', 'listen'], 'players', [.7, .5, .3], ['Communia esse amicorum inter se omnia.', 'Between friends everything is shared.', 'Terentius, Adelphoe 804']],
    ['So the hard brother tries smiling. He gives away the easy one’s money, his field and his freedom, and finds that everybody loves him. Fathers on the benches look at their sons.', ['stand', 'cheer', 'clap'], 'crowd', [.9, .8, .5]]
  ]),
  play('quintus', 'comedy', 'Fabula togata', 'Quintus', 'Quintus', 'Titinius', 158, 'the second century', 'citizen wife slave', 'Titinius wrote of small towns in Italy, their weavers, their fullers and their daughters. Of this play there are a title and a few lines. The rest is made up.', [
    ['No Greeks this time. The doors are a fuller’s and his neighbour’s, and the people on the stage wear togas.', ['stand', 'sermo', 'listen'], 'stage', [.5, .4, .3]],
    ['Two strangers have come about the cloth. The fuller’s man is asked what sort of people they are.', ['listen', 'stand', 'contentio'], 'players', [.8, .3, .1], ['Qui Obsce et Volsce fabulantur, nam Latine nesciunt.', 'The sort that talk Oscan and Volscian, for they know no Latin.', 'Titinius, Quintus (Festus 204 L)']],
    ['Half of the benches laugh, and the other half look round to see who did.', ['scorn', 'listen', 'cheer'], 'crowd', [.4, .5, .2]]
  ], { turns: { seats: 5 } }),
  play('pappus', 'comedy', 'Fabula Atellana', 'Pappus praeteritus', 'Pappus Loses the Election', 'Novius', 90, 'about 90', 'old cook slave', 'The masks came from Atella in Campania, and Livy thought them very old (Livy 7.2). Novius and Pomponius wrote them down in the time of Sulla, and each of them had a Pappus who stood for office.', [
    ['Everybody knows the masks: Pappus the old fool, Bucco with his cheeks, Maccus the clown, and Dossennus with the hump, who eats.', ['stand', 'clap', 'scorn'], 'stage', [.7, .2, .1]],
    ['Pappus is a candidate, and gives dinners. His son has seen the bill.', ['amplificatio', 'listen', 'contentio'], 'players', [.9, .5, .2], ['Dum istos invitabis suffragatores, pater, prius in capulo quam in curuli sella suspendes natis.', 'While you are feeding those voters, father, you’ll have your buttocks in a coffin before they’re in the magistrate’s chair.', 'Novius, Pappus praeteritus (Nonius 4)']],
    ['He loses. He has a comfort ready, and three men in the front row do not laugh.', ['sermo', 'scorn', 'cheer'], 'crowd', [1, -.2, .3], ['Populis voluntas haec est et volgo datast: refragabunt primo, suffragabunt post, scio.', 'That is how the people are. They’ll vote against me first and for me afterwards, I know.', 'Pomponius, Pappus praeteritus (Nonius 468)']]
  ], { turns: { pointed: 6 } }),
  play('publilius', 'comedy', 'Mimus', 'Mimus', 'A mime of Publilius the Syrian', 'Publilius Syrus', 47, 'before 46', 'slave girl citizen', 'He had come from Syria as a slave. He was cheered in the towns of Italy before Caesar called him to Rome in 46 BCE and gave him the palm over an old knight, Laberius (Macrobius, Saturnalia 2.7). His maxims were learnt in schools.', [
    ['No masks and no boots, and the women are played by women. There is a cupboard, a husband at the door, and somebody in the cupboard.', ['run', 'stand', 'fist'], 'stage', [.8, .1, -.1]],
    ['In the middle of it the Syrian stops, and lets fall a sentence. People say it over to one another.', ['contentio', 'listen', 'listen'], 'players', [.7, .6, .3], ['Comes facundus in via pro vehiculo est.', 'A good talker on the road is as good as a carriage.', 'Publilius Syrus (Macrobius, Saturnalia 2.7)']],
    ['Then the husband dies, or says that he does, and the heir is sent for.', ['fallen', 'scorn', 'sermo'], 'crowd', [1, .7, .4], ['Heredis fletus sub persona risus est.', 'The tears of an heir are laughter under a mask.', 'Publilius Syrus (Gellius 17.14)']]
  ]),
  play('disexapaton', 'comedy', 'Κωμῳδία', 'Δὶς ἐξαπατῶν', 'The Double Deceiver', 'Menander', 400, 'about 300', 'slave youth father', 'It was two hundred years old and still played. Plautus had made The Two Bacchises out of it. Some of the Greek came back out of the sand of Egypt in the twentieth century.', [
    ['A young man believes that his friend has taken his girl. There are two girls, and they are sisters.', ['listen', 'fist', 'stand'], 'stage', [.5, .4, .2]],
    ['The slave tells his old master, to his face, that he has lived too long.', ['contentio', 'stand', 'listen'], 'players', [.8, .5, .3], ['Ὃν οἱ θεοὶ φιλοῦσιν ἀποθνῄσκει νέος.', 'He whom the gods love dies young.', 'Μένανδρος, Δὶς ἐξαπατῶν (Plautus, Bacchides 816–817)']],
    ['He cheats him twice, as the title promised, and the old man ends by paying for both sisters and going in to dinner.', ['cheer', 'clap', 'scorn'], 'crowd', [1, .6, .5]]
  ], { greek: true }),
  play('aegisthus', 'tragedy', C, 'Aegisthus', 'Aegisthus', 'Livius Andronicus', 240, 'after 240', 'herald king brute', 'Livius Andronicus is thought to have come from Tarentum. He put the first Latin play on a stage at Rome in the games of 240 BCE (Cicero, Brutus 72). A few lines of this one are left; the rest is told after the Greeks.', [
    ['The double pipe. A man comes on in high boots, from the war, and tells the square how the plunder was divided.', ['contentio', 'stand', 'stand'], 'stage', [.1, .4, .2], ['Nam ut Pergama accensa et praeda per participes aequiter partita est.', 'For when Pergamum was burnt, and the spoil shared out fairly among the partners…', 'Livius Andronicus, Aegisthus (Nonius 512)']],
    ['Agamemnon goes in at the middle door, over a cloth that was not laid there in kindness. Something falls.', ['listen', 'walk', 'stand'], 'players', [0, .3, .3]],
    ['Another man comes out in the king’s cloak, and asks why nobody speaks.', ['listen', 'fallen', 'amplificatio'], 'crowd', [.2, .7, .5]]
  ]),
  play('hector', 'tragedy', C, 'Hector proficiscens', 'Hector Sets Out', 'Naevius', 235, 'after 235', 'prince king wife', 'Cicero loved this line and quoted it three times. Very little else is left of the play.', [
    ['Hector goes round the altar with his helmet under his arm. The old king has praised him before the whole house.', ['sermo', 'acclaim', 'listen'], 'stage', [.4, .6, .5], ['Laetus sum laudari me abs te, pater, a laudato viro.', 'I am glad to be praised by you, father, a man whom men praise.', 'Naevius, Hector proficiscens (Cicero, Tusculanae 4.67)']],
    ['His wife stands in the doorway with the child. She has seen how it ends, and does not say so.', ['listen', 'stand', 'sermo'], 'players', [.2, .4, .5]],
    ['He goes off by the side that leads to the plain. A good many on the benches have gone off by that side.', ['walk', 'acclaim', 'listen'], 'crowd', [.7, .8, .8]]
  ]),
  play('andromacha', 'tragedy', C, 'Andromacha', 'Andromache', 'Ennius', 190, 'about 190', 'mourner brute herald', 'Ennius came from Rudiae, near Brundisium, and said that he had three hearts, because he spoke Greek, Oscan and Latin (Gellius 17.17).', [
    ['Hector’s widow sits on the ground among the baggage of the men who took her city.', ['sermo', 'guard', 'stand'], 'stage', [.1, .5, .4], ['Quid petam praesidi aut exequar? Quove nunc auxilio exili aut fugae freta sim?', 'What shelter shall I look for? What refuge, in exile or in flight, is there to trust in now?', 'Ennius, Andromacha (Cicero, Tusculanae 3.44)']],
    ['She turns to the painted walls behind her.', ['amplificatio', 'guard', 'listen'], 'players', [.3, .6, .6], ['O pater, o patria, o Priami domus!', 'O father, O my country, O house of Priam!', 'Ennius, Andromacha (Cicero, Tusculanae 3.44)']],
    ['They have come for the boy. Nobody in the square moves.', ['fallen', 'walk', 'listen'], 'crowd', [-.1, .3, .4]]
  ]),
  play('medea', 'tragedy', C, 'Medea exul', 'Medea in Exile', 'Ennius', 185, 'about 185', 'nurse queen prince', 'Ennius took it from Euripides. Cicero speaks of such plays as put into Latin word for word (Cicero, On Ends 1.4).', [
    ['An old nurse stands alone before the house and curses a ship.', ['contentio', 'stand', 'stand'], 'stage', [.2, .5, .3], ['Utinam ne in nemore Pelio securibus caesa accidisset abiegna ad terram trabes.', 'I wish that in Pelion’s wood the pine had never been cut by axes and fallen to the ground.', 'Ennius, Medea exul (Ad Herennium 2.34)']],
    ['Medea tells the women what men do not know. Here and there on the benches a woman nods.', ['listen', 'contentio', 'stand'], 'players', [.5, .3, .3], ['Nam ter sub armis malim vitam cernere, quam semel modo parere.', 'I would sooner risk my life three times under arms than give birth once.', 'Ennius, Medea exul (Varro, De lingua Latina 6.81)']],
    ['The children go in. The pipe goes on by itself for as long as it takes.', ['listen', 'walk', 'fallen'], 'crowd', [-.3, .4, .5]]
  ]),
  play('telamo', 'tragedy', C, 'Telamo', 'Telamon', 'Ennius', 180, 'about 180', 'king prince mourner', 'At this line, Cicero says, the people clapped loudly and agreed (Cicero, On Divination 2.104).', [
    ['Telamon sent two sons to Troy, and one has come home.', ['stand', 'listen', 'listen'], 'stage', [.1, .4, .3]],
    ['He asks the living one where his brother is. It takes a long time to answer.', ['contentio', 'sermo', 'listen'], 'players', [.1, .5, .4]],
    ['The old man looks up.', ['amplificatio', 'listen', 'fallen'], 'crowd', [.9, .3, -.6], ['Ego deum genus esse semper dixi et dicam caelitum, sed eos non curare opinor quid agat humanum genus.', 'I have always said, and I will say, that there are gods in heaven. But I think that they do not care what mankind does.', 'Ennius, Telamo (Cicero, De divinatione 2.104)']]
  ], { turns: { encore: 6 } }),
  play('iliona', 'tragedy', C, 'Iliona', 'Ilione', 'Pacuvius', 160, 'about 160', 'mourner ghost king', 'Pacuvius came from Brundisium, was a painter too, and was the nephew of Ennius. Horace tells of the actor Fufius, who was drunk in this part and slept while twelve hundred people called him (Horace, Satires 2.3).', [
    ['Ilione has brought up her brother as her son and her son as her brother, so that one of them at least might live. Her husband has been paid to kill one, and has killed the wrong one.', ['listen', 'stand', 'contentio'], 'stage', [0, .5, .3]],
    ['She sleeps. A ghost comes up out of the ground.', ['fallen', 'amplificatio', 'stand'], 'players', [.2, .6, .7], ['Mater, te appello, tu quae curam somno suspensam levas… surge et sepeli natum.', 'Mother, I call you, whose care hangs light in sleep… rise up, and bury your son.', 'Pacuvius, Iliona (Cicero, Tusculanae 1.106)']],
    ['She wakes, and puts out her hands, and he sinks between them.', ['amplificatio', 'stoop', 'stand'], 'crowd', [.5, .8, .8]]
  ], { turns: { drunk: 9 } }),
  play('chryses', 'tragedy', C, 'Chryses', 'Chryses', 'Pacuvius', 140, 'about 140', 'youth youth king', 'Laelius saw the whole theatre stand up and clap at the two friends in a new play by Pacuvius (Cicero, On Friendship 24). He does not say which. Many have thought of this one.', [
    ['The king will kill Orestes, and does not know which of the two prisoners he is.', ['stand', 'stand', 'contentio'], 'stage', [.1, .4, .4]],
    ['He asks. Both of them step forward.', ['contentio', 'contentio', 'listen'], 'players', [.7, .8, .6], ['Ego sum Orestes. — Immo enimvero ego sum, inquam, Orestes.', '“I am Orestes.” “No: I tell you that I am Orestes.”', 'Pacuvius (Cicero, De finibus 5.63)']],
    ['The omens are asked, and somebody says what he thinks of people who ask them.', ['listen', 'sermo', 'scorn'], 'crowd', [.7, .4, -.7], ['Nam isti qui linguam avium intellegunt plusque ex alieno iecore sapiunt quam ex suo, magis audiendum quam auscultandum censeo.', 'Those who understand the speech of birds, and learn more from another’s liver than from their own, should be heard, I think, rather than heeded.', 'Pacuvius, Chryses (Cicero, De divinatione 1.131)']]
  ], { turns: { standing: 9 } }),
  play('atreus', 'tragedy', C, 'Atreus', 'Atreus', 'Accius', 138, 'about 138', 'king brute herald', 'Accius read it to old Pacuvius at Tarentum, who found it grand, and a little hard. So much the better, said Accius: hard apples ripen (Gellius 13.2).', [
    ['Two brothers and one throne. The elder has asked the younger home, and will forgive him at dinner.', ['sermo', 'stand', 'listen'], 'stage', [.1, .5, .3]],
    ['An adviser says that people will hate him for it.', ['contentio', 'listen', 'stand'], 'players', [-.3, -.2, .1], ['Oderint, dum metuant.', 'Let them hate, so long as they fear.', 'Accius, Atreus (Cicero, De officiis 1.97)']],
    ['The dish is uncovered. A messenger says that the sun has turned round in the sky.', ['amplificatio', 'fallen', 'listen'], 'crowd', [-.4, .5, .6]]
  ], { turns: { pointed: 5 } }),
  play('brutus', 'tragedy', 'Fabula praetexta', 'Brutus', 'Brutus', 'Accius', 133, 'about 133', 'king citizen mourner', 'It is a play about Romans in the purple border, written for a Brutus who claimed the old one as his ancestor. In 57 BCE the crowd had a line of it a thousand times over, for the sake of Cicero (Cicero, For Sestius 123).', [
    ['King Tarquin has had a dream. A ram knocked him down, and the sun ran the wrong way.', ['contentio', 'listen', 'stand'], 'stage', [.2, .5, .5]],
    ['His diviners answer him with great care.', ['listen', 'sermo', 'stand'], 'players', [.3, .6, .6], ['Rex, quae in vita usurpant homines, cogitant, curant, vident, ea si cui in somno accidunt, minus mirum est.', 'King, if what men do in life, and think, and care for, and see, comes to one of them in his sleep, it is no wonder.', 'Accius, Brutus (Cicero, De divinatione 1.45)']],
    ['Lucretia is carried in. The man whom everybody took for a fool holds up the knife and swears. There is no king on the stage after that.', ['stand', 'amplificatio', 'fallen'], 'crowd', [1, .9, .7]]
  ], { turns: { encore: 5 } }),
  play('medeia', 'tragedy', 'Τραγῳδία', 'Μήδεια', 'Medea', 'Euripides', 400, 'Athens, 431', 'nurse queen prince', 'The Sicilians were mad about Euripides. Athenians taken prisoner in 413 BCE were let go, it was said, for teaching them his verses (Plutarch, Nicias 29).', [
    ['An old nurse curses a ship, in the words that Athens first heard in 431.', ['contentio', 'stand', 'stand'], 'stage', [.2, .5, .3]],
    ['Medea tells the women of Corinth what men say of them.', ['listen', 'contentio', 'stand'], 'players', [.5, .4, .3], ['Ὡς τρὶς ἂν παρ’ ἀσπίδα στῆναι θέλοιμ’ ἂν μᾶλλον ἢ τεκεῖν ἅπαξ.', 'I would rather stand three times beside a shield than give birth once.', 'Εὐριπίδης, Μήδεια 250–251']],
    ['She goes up over the roof in the chariot of the Sun, with the children. The crane creaks, and nobody hears it.', ['listen', 'amplificatio', 'fallen'], 'crowd', [-.2, .7, .7]]
  ], { greek: true }),
  play('troades', 'tragedy', 'Τραγῳδία', 'Τρῳάδες', 'The Trojan Women', 'Euripides', 400, 'Athens, 415', 'mourner king wife', 'It was given at Athens in 415 BCE, in the spring in which the fleet was made ready to sail against Sicily.', [
    ['Troy is burning behind the painted front. The women wait to be told whose they are.', ['listen', 'sermo', 'stand'], 'stage', [0, .5, .4]],
    ['Menelaus has come for his wife. The old queen prays before him, and he says that he never heard a prayer like it.', ['amplificatio', 'listen', 'stand'], 'players', [.2, .6, .1], ['Ὦ γῆς ὄχημα κἀπὶ γῆς ἔχων ἕδραν, ὅστις ποτ’ εἶ σύ, δυστόπαστος εἰδέναι, Ζεύς.', 'You who carry the earth and have your seat upon it, whoever you are, hard to guess and to know: Zeus.', 'Εὐριπίδης, Τρῳάδες 884–886']],
    ['They bring back the child on his father’s shield, and wash him, and bury him in it. Then the trumpet sounds for the ships.', ['fallen', 'walk', 'listen'], 'crowd', [-.2, .5, .6]]
  ], { greek: true })
]);
const BY_ID = new Map(REPERTOIRE.map(p => [p.id, p]));
export const playOf = id => BY_ID.get(id) ?? null;
/** What can be given in a year BCE, the newest first: Latin plays, or Greek ones in a Greek city. */
export const playable = (kind, year, greek = false) => REPERTOIRE.filter(p => p.kind === kind && p.greek === greek && year <= p.since).sort((a, b) => a.since - b.since);

/**
 * How an afternoon can go: a heading, what happened (`{who}` is a man of the council), what it is worth beyond the purse to households,
 * council and priests, and the benches' temper at the end. The troubles are those the ancients complain of: the rope-walker (Terence, Hecyra), the sleeping
 * actor (Horace, Satires 2.3), verses aimed at somebody present (Cicero, Letters to Atticus 2.19, For Sestius 118–123), a syllable too few (Cicero, On the Orator
 * 3.196), hired clappers (Plautus, Amphitruo 65–85), quarrels over seats (Lex Ursonensis 125–127), a house on its feet (Cicero, On Friendship 24).
 */
export const TURNS = Object.freeze({
  quiet: ['A good afternoon', 'Nothing went wrong. People walked home saying the names to one another.', [0, 0, 0], [.6, .6, .5]],
  encore: ['“Again!”', 'They made him say the line again, and then a third time. The piper had to find his place.', [1, 0, 0], [1, .7, .5]],
  pointed: ['A line that was meant for somebody', 'At one verse every head on the benches turned to {who}. He went on looking at the stage as if he had heard nothing.', [1, -1, 0], [1, -.5, .2]],
  ropewalker: ['The benches emptied', 'Somebody said that a rope-walker had set up outside the gate. By the last scene the players had a few children, a dog and the town council.', [-1, 0, 0], [-.6, .4, .2]],
  rain: ['Rain', 'It came on before the end. The piper went on playing under his cloak, and half of the benches went home.', [0, 0, 0], [-.1, .1, .1]],
  syllable: ['A verse too short', 'One line came out a syllable short. The back rows, who cannot write, hissed until he had said it properly.', [0, 0, 0], [.2, .5, .3]],
  claque: ['Hired hands', 'Twenty men by the second pillar clapped whenever the young man spoke, and once when he had not. Somebody had paid them.', [0, -1, 0], [.4, -.2, .2]],
  seats: ['A quarrel over a bench', 'Two men of the council had been given the same seat. Nobody looked at the stage until it was settled.', [0, -1, 0], [.5, -.4, .1]],
  child: ['A question from the front', 'In the silence a child asked what had happened to the lady. It was the one line that everybody remembered.', [1, 0, 0], [.8, .6, .6]],
  standing: ['They stood up', 'The whole of the benches stood up and clapped, for something that nobody had really done.', [1, 1, 0], [1, 1, .7]],
  drunk: ['Ilione did not wake', 'The man who played her had dined first. The ghost called, and called again, and in the end the whole square called with him: “Mother, I call you!”', [1, -1, 0], [1, -.1, -.2]]
});
const ORDINARY = Object.freeze({ comedy: { quiet: 3, encore: 3, pointed: 2, ropewalker: 2, rain: 2, claque: 2, seats: 2, syllable: 1, child: 1 }, tragedy: { quiet: 3, encore: 2, pointed: 2, standing: 2, syllable: 2, child: 2, rain: 2, seats: 1, ropewalker: 1 } });
/** How the play given on a day of a campaign went: a key of TURNS. */
export function turnOf(seed, day, id) {
  const p = playOf(id), odds = Object.entries({ ...ORDINARY[p.kind], ...p.turns }), all = odds.reduce((n, [, k]) => n + k, 0); let at = keyedRandom(seed, 'play', id, day) % all;
  for (const [turn, k] of odds) if ((at -= k) < 0) return turn;
}
