// The three other pastimes in words: knucklebones, flashing fingers, and a show of gladiators. As with the boards (boards/lore.js), every rule
// says whether somebody wrote it down, whether it has been worked out from what they wrote, or whether it is ours.
import { attested, inferred, invented } from '../boards/lore.js';

export const PASTIMES = Object.freeze({
  tali: {
    name: 'Knucklebones', latin: 'Tali', kind: 'Luck, money and nerve',
    text: 'Four bones and a heap of coins. Dogs and sixes pay into the middle. Venus takes it all.',
    levels: { easy: { nerve: 0 }, normal: { nerve: 1 }, hard: { nerve: 2 } },
    how: [
      attested('Four ankle bones of a sheep are thrown. Each comes to rest on one of four sides, which count one, three, four and six. There is no two and no five.', 'Pollux 9.99–100. Bones by the hundred have been found in graves.'),
      attested('Four different sides are Venus, the best throw of all. Four ones are the vultures. A one is also called a dog.', 'Plautus, Asinaria 905 and Curculio 357–359; Cicero, On Divination 1.23.'),
      attested('For every dog and every six a coin goes into the middle, and whoever throws Venus takes all that lies there.', 'Augustus in a letter (Suetonius, Augustus 71.2): the only rules for money that survive, and a generation later than the Republic.'),
      invented('Whoever has the bones may throw up to three times before he hands them on.', 'So that there is something to decide.'),
      invented('The evening ends when Venus has come three times, or when you have nothing left, or nobody else has. The fullest purse has won.', 'An evening has to end somewhere.'),
      inferred('Playing dice for money was against the law, except at the Saturnalia. Whoever was convicted paid four times what he had staked.', 'Plautus, Miles 164, may already joke about such a law; Cicero, Philippics 2.56, names a man condemned under it. The fine is in an ancient note on Cicero (Pseudo-Asconius on Against Caecilius 24).'),
      invented('In the back room there may be a knock at the door. Sweep up the bones, and everybody takes back what he put in. Play on, and one knock in three is the aedile’s man.', 'How often anybody was caught, nobody says.')
    ],
    source: 'In the Curculio a soldier stakes his ring against a cloak. He calls on his girl and throws four vultures; the parasite calls on Hercules, throws the best throw there is, and has the ring. The broad sides of a bone come up about three times as often as the narrow ones: here two throws in five for the three and nearly as many for the four, one in eight each for the one and the six. That makes Venus one throw in twenty. Nothing suggests that the Romans reckoned it out.'
  },
  micare: {
    name: 'Flashing fingers', latin: 'Digitis micare', kind: 'Quick, and all in the reading',
    text: 'Throw out a hand and call what the two hands will show together. If you are right, the point is yours.',
    levels: { easy: { habit: 1, eye: 0, lies: .55, lamp: .2 }, normal: { habit: .45, eye: 1, lies: .4, lamp: .4 }, hard: { habit: 0, eye: 2, lies: .3, lamp: .5 } },
    how: [
      attested('Two people flash their fingers at one another. It settles a thing by chance, as lots and dice do.', 'Cicero, On Duties 3.90 and On Divination 2.85.'),
      inferred('Both show one to five fingers at the same moment, and each calls a number. Whoever has called the sum has the point. If both have, or neither, nobody has it.', 'So the Italian morra is played, which seems to be the same game. No ancient writer explains the rules.'),
      invented('Five points win.', 'Morra is played to various numbers.'),
      attested('Of an honest man they said that you could play it with him in the dark.', 'Cicero, On Duties 3.77, who calls it a worn old saying of the country people.'),
      invented('In the dark one of the two has to be taken at his word, by turns: he says how many fingers he showed. The other believes him, or sends for the lamp. A lie that comes to light gives the other the point. Whoever was wrongly doubted scores one more.', 'The saying is old. How such a game would have gone is ours.')
    ],
    source: 'Latin has only the verb, micare; the noun micatio, which many books give as the name of the game, is modern. Cicero has two men in the water with one plank between them, both of them wise and good, who settle in this way which of them shall live.'
  },
  munus: {
    name: 'Gladiators', latin: 'Munus gladiatorium', kind: 'Sword, shield and breath',
    text: 'Sand is strewn in the forum, and armed men fight at a great man’s funeral. Fight yourself, or give the show and judge.',
    levels: { easy: { skill: .15, tempo: 1.5 }, normal: { skill: .45, tempo: 1.25 }, hard: { skill: .85, tempo: 1.08 } },
    how: [
      attested('Armed men fight in pairs, in the forum, at the funeral of a great man.', 'At Rome from 264 BCE: three pairs for Brutus Pera, in the cattle market (summary of Livy 16; Valerius Maximus 2.4.7). There were 22 pairs in 216 (Livy 23.30) and 74 men in 174 (Livy 41.28).'),
      attested('The Samnite has a long shield, one greave and a crested helmet.', 'Livy 9.40, who says that the Campanians armed their gladiators so, to mock the Samnites.'),
      inferred('The Gaul has a long blade without a point. It only cuts, is of little use close in, and may bend on a shield. Then he has to step back and straighten it under his foot.', 'So Polybius describes the swords of the Gauls (2.30 and 2.33). Blades that have been found make many doubt that they bent.'),
      inferred('The Thracian has a small shield, two greaves and a curved blade that reaches round a shield.', 'Cicero knows gladiators armed as Thracians (Philippics 6.13 and 7.17). Pictures of their arms are mostly later.'),
      invented('Every blow costs breath, and so does every blow that is stopped. A shield raised at the last moment throws the blade aside. A shove opens a man who hides behind his shield.', 'How they fought, step by step, nobody wrote down.'),
      attested('Some fights went on until one was wounded, others until there was no mercy.', 'Livy 41.20, of the shows that Antiochus IV gave in the Roman fashion.'),
      inferred('A beaten man lays down his shield and raises a finger. The giver looks to the crowd, and lets him go or does not.', 'Cicero, Tusculan Disputations 2.41, has wounded men send to ask their masters what they wish. The finger is known from later pictures.'),
      inferred('A man who does not come back has to be paid for.', 'So a contract has it in the second century CE (Gaius 3.146).')
    ],
    source: 'The best of all gladiators “since men were men” was Pacideianus, says Lucilius in the second century BCE, who matched him in verse with one Aeserninus, a Samnite. What is not here belongs to later times: the net and the trident, helmets that hide the face, the stone amphitheatre in every town. The thumb is first heard of under the emperors, and nobody knows which way it was turned.'
  }
});
