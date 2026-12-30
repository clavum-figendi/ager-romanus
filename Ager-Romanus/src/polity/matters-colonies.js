// One-scene decisions. Each source concerns the setting. The people and their choices are invented.
import { o } from './kit.js';
import { tale } from './tales.js';
import { at, during, season } from './tale-kit.js';

const luna = at('luna-177'), plain = at('copia-193'), war = at('copia-72');
const gulf = at('turris-41'), ford = at('aleria-81'), lake = at('buthrotum-43'), riders = at('equestris-45'), pass = at('muranum-132');
/** Does a road cross the water anywhere on the map of the town? */
const bridged = w => w.map.tiles.some(t => t.road && t.terrain === 'water');
const choice = (id, label, result, support, oppose) =>
  o(id, label, result, { leans: { [support]: 8, [oppose]: -5 } });
function scene(when, place, source, title, text, options, dated = false) {
  return tale({ when, place, source: 'Invented scene. ' + source, once: true, dated,
    scenes: [{ title, text, options }] });
}

export const COLONIES = Object.freeze({
  'luna-boundary': scene(season(luna, 21, 180), 'The Pisan boundary', 'Livy 45.13', 'Thirty paces',
    'A Pisan walks thirty paces into the new lot and puts his hand on a stone. His father set it there. He asks the surveyor how old his cord is.', [
      choice('line', 'Keep the survey', 'The plough turns just short of his hand.', 'new', 'old'),
      choice('walk', 'Walk the line with elders from both sides', 'By dusk they agree on the course of a ditch that has been dry for years.', 'old', 'new'),
      choice('split', 'Divide the strip', 'Each man takes fifteen paces. They measure the paces too.', 'smallholders', 'landed')]),
  'luna-apuan': scene(season(luna, 255, 350), 'The hill path', 'Livy 40.38, 40.41', 'The first snow',
    'A family has brought its goats down from the hills. The children carry seed corn in the folds of their cloaks. They ask for a place to sow it.', [
      choice('stay', 'Find them a vacant plot', 'They put the goats under cover and go straight out to dig.', 'labourers', 'landed'),
      choice('return', 'Send them home with provisions', 'At the bend the youngest turns to count the roofs.', 'landed', 'labourers')]),
  'luna-fleet': scene(season(luna, 70, 210), 'The quay', 'Livy 34.8', 'Room for the fleet',
    'A legate wants every merchant vessel off the quay. Asked when the fleet will sail again, he looks at the clouds.', [
      choice('clear', 'Clear the whole quay', 'The wine travels the last mile on shoulders.', 'veterans', 'traders'),
      choice('share', 'Keep a berth for cargo', 'The last crew ashore must walk across three decks.', 'traders', 'veterans')]),
  'luna-billets': scene(during(luna, 170, 180, 355), 'The bakehouse', 'Livy 43.9', 'Bread until spring',
    'The allies have billets for the winter. The baker asks which door to knock on for his money.', [
      choice('hosts', 'Charge the hosts', 'Two houses find that their spare rooms leak.', 'traders', 'landed'),
      choice('army', 'Ask the officers for payment', 'The baker goes away with a tablet under his arm.', 'landed', 'veterans')], true),
  'luna-cheese': scene(season(luna, 90, 300), 'The cheese stalls', 'The moon stamp is a much later conceit from Martial 13.30.', 'Two moons',
    'A dairyman stamps a crescent into each cheese. A second moon has risen across the street, three coins cheaper.', [
      choice('mark', 'Reserve the mark for the first dairy', 'By morning the other cheeses bear little suns.', 'old', 'new'),
      choice('name', 'Have both add their names', 'A customer asks which of them owns the cow.', 'new', 'old')]),

  'copi-third': scene(season(plain, 21, 190), 'The reserved land', 'Livy 35.9', 'The third kept back',
    'The graziers offer rent for the ground held for settlers still to come. They have brought witnesses to see you take it.', [
      choice('rent', 'Take rent for a single season', 'The receipt is put away very carefully.', 'landed', 'new'),
      choice('move', 'Move the sheep', 'There is grass up to the knees and nobody to eat it.', 'new', 'landed')]),
  'copi-streets': scene(season(plain, 35, 220), 'Dionysias', 'Diodorus 12.10', 'The third avenue',
    'The surveyor numbers the avenues. A woman who has sold oil on Dionysias for forty years asks him where he has put it.', [
      choice('names', 'Keep the Greek names', 'The surveyor hires her grandson to read them.', 'old', 'new'),
      choice('both', 'Put numbers beside the names', 'The oil now comes from two addresses.', 'traders', 'old')]),
  'copi-river': scene(season(plain, 140, 350), 'The Crathis', 'Strabo 6.1.13', 'A breach in the bank',
    'The river is running through the little plots. Close the gap and it will go through the vineyard opposite.', [
      choice('close', 'Rebuild the bank', 'The vines stand knee deep in brown water.', 'smallholders', 'landed'),
      choice('leave', 'Save the vines', 'The families carry their tools uphill.', 'landed', 'smallholders')]),
  'copi-hair': scene(season(plain, 60, 260), 'The baths', 'Strabo 6.1.13 and Pliny 31.13', 'Gold by the jug',
    'A bath keeper sells river water to turn dark hair gold. His daughter, who draws it every day, has hair as black as pitch.', [
      choice('trial', 'Ask for a demonstration', 'He says the treatment takes a year.', 'labourers', 'traders'),
      choice('sell', 'Let the buyers judge', 'Empty jugs are worth twice as much by evening.', 'traders', 'labourers')]),
  'copi-gates': scene(season(plain, 200, 330), 'The old gate', 'Livy 25.15', 'The key in 212',
    'An old man says he knows who opened the gate to Hannibal. His neighbour has just been allotted the better half of their orchard.', [
      choice('hear', 'Hear the witnesses', 'All remember the day. None remembers seeing a key.', 'new', 'old'),
      choice('leave', 'Leave the allotment standing', 'The two men pick olives on different days.', 'old', 'new')]),

  'copi-known': scene(during(war, 72, 140, 210), 'The hill track', 'An imagined meeting during the war.', 'A familiar face',
    'You know the man scouting the road. Last winter he kept your sheep. He used to come in by the kitchen.', [
      choice('call', 'Call him by name', 'He points out the road the wagons should avoid.', 'labourers', 'landed'),
      choice('guard', 'Tell the watch', 'The watch finds his old crook against a tree.', 'landed', 'labourers')], true),
  'copi-doors': scene(during(war, 72, 175, 245), 'The gate', 'Appian 1.117', 'Before the column arrives',
    'The gate swings freely. The bar is under a pile of grain sacks. Outside, people are still coming in from the farms.', [
      choice('open', 'Leave a passage for the families', 'The last handcart comes in on one wheel.', 'smallholders', 'veterans'),
      choice('bar', 'Find the bar', 'The porter takes the sacks home as wages.', 'veterans', 'smallholders')], true),
  'copi-iron': scene(during(war, 72, 180, 260), 'The smithy', 'Appian 1.117', 'Iron for Spartacus',
    'A dealer wants to load his iron in your street. The buyers from the hills have brought cattle in payment.', [
      choice('load', 'Let him weigh it here', 'A steer gets into the potter’s yard.', 'traders', 'veterans'),
      choice('refuse', 'Send the carts away', 'At night you hear wheels on the next street.', 'veterans', 'traders')], true),
  'copi-silver': scene(during(war, 72, 150, 225), 'The sanctuary', 'An imagined precaution during the war.', 'Where to put the silver',
    'The priest has packed the bowls in wool. He needs a house with a dry cellar and a discreet household.', [
      choice('hide', 'Offer your cellar', 'By evening everyone knows where the priest went.', 'old', 'new'),
      choice('seal', 'Seal the chest in public', 'Six witnesses sleep beside it.', 'new', 'old')], true),
  'copi-list': scene(during(war, 72, 260, 355), 'The market', 'Plutarch, Crassus 10–11. The list is invented.', 'The officer’s list',
    'An officer of Crassus wants the names of those who sold to the column. The clerk asks whether bread counts.', [
      choice('iron', 'List the arms dealers alone', 'The baker puts down his travelling bag.', 'traders', 'veterans'),
      choice('all', 'Copy the entire market roll', 'The officer finds his own mule driver on it.', 'veterans', 'traders')], true),

  'turr-tower': scene(season(gulf, 21, 190), 'The old tower', 'The surviving nuraghi of Sardinia.', 'A wall already built',
    'The mason wants the stone of the nuraghe. The shepherd in the doorway says his father kept goats here too.', [
      choice('leave', 'Leave the tower standing', 'The goats watch the masons go uphill for stone.', 'old', 'new'),
      choice('fallen', 'Take only fallen blocks', 'The shepherd marks the lintel with chalk.', 'new', 'old')]),
  'turr-names': scene(season(gulf, 40, 220), 'The roll of candidates', 'Freed people appear in local inscriptions. The candidacy is conjectural.', 'Whose leave?',
    'A freedman stands for aedile. His former master’s agent would like to know who gave him leave.', [
      choice('roll', 'Read out his name from the roll', 'The candidate answers to all three names.', 'freed', 'landed'),
      choice('hear', 'Hear the agent first', 'He produces a letter about a debt for sandals.', 'landed', 'freed')]),
  'turr-sails': scene(season(gulf, 80, 270), 'The gulf', 'Appian 5.56', 'Forty sails',
    'The lookout has counted forty sails. Asked whose they are, he offers to count them again.', [
      choice('boat', 'Send a boat to ask', 'The pilot takes two cloaks of different colours.', 'traders', 'veterans'),
      choice('bar', 'Bar the storehouse', 'The keys are on a ship in the gulf.', 'veterans', 'traders')]),
  'turr-three': scene(season(gulf, 130, 300), 'The grain quay', 'Appian 5.66–72', 'Three receipts',
    'A baker at Ostia, a captain of Sextus and Octavian’s quaestor have each bought the same wheat. Only the baker has paid.', [
      choice('baker', 'Honour the payment', 'The baker sends a sample loaf. It is very hard.', 'traders', 'veterans'),
      choice('hold', 'Keep the wheat under guard', 'All three customers send somebody to guard it.', 'veterans', 'traders')]),
  'turr-fever': scene(season(gulf, 100, 260), 'The lagoon', 'Strabo 5.2.7', 'The richest ground',
    'The black soil by the lagoon grows grain taller than a man. Nobody who works there wants to sleep beside it in summer.', [
      choice('lots', 'Draw lots for the fields', 'The winners go up the slope at sunset.', 'new', 'landed'),
      choice('share', 'Share the work by turns', 'The first dispute concerns whose turn ends at dusk.', 'labourers', 'new')]),

  'aler-honey': scene(season(ford, 21, 180), 'The hollow tree', 'Diodorus 5.14', 'Who found the bees?',
    'The owner of the lot cut out a comb this morning. A herdsman shows you the mark he cut in the bark last spring when he found the swarm.', [
      choice('mark', 'Honour the older mark', 'The herdsman leaves a piece of comb on the sill.', 'old', 'new'),
      choice('lot', 'Give it to the owner of the tree', 'By sunset every hive in the valley has a fence.', 'new', 'old')]),
  'aler-horn': scene(season(ford, 50, 250), 'The sheepfold', 'Polybius 12.4', 'Eighty willing sheep',
    'A man has learnt his neighbour’s horn call. Eighty sheep followed him home. He says he never laid a hand on them.', [
      choice('return', 'Have him drive them back', 'They follow him home again.', 'smallholders', 'new'),
      choice('call', 'Let the two men call in turn', 'The flock chooses the man with the salt.', 'old', 'smallholders')]),
  'aler-lots': scene(season(ford, 30, 200), 'The old graves', 'The cemetery at Casabianda.', 'A stool on the line',
    'The survey runs through a burial ground. An old woman has carried a stool there. She lifts her feet to let the cord pass.', [
      choice('bend', 'Take the line round the graves', 'Her grandson comes out to hold the corner.', 'old', 'new'),
      choice('path', 'Keep a path through the allotment', 'She leaves the stool to mark the entrance.', 'new', 'old')]),
  'aler-wax': scene(season(ford, 160, 320), 'The storehouse', 'Livy 40.34 and 42.7', 'A cart of wax',
    'The driver from Venicium says the wax is paid. You have no order to collect any. He waits for a receipt.', [
      choice('paid', 'Write that it was paid', 'He reads the word twice and folds the tablet shut.', 'old', 'traders'),
      choice('return', 'Send the load back', 'The bees have found the cart before it leaves.', 'traders', 'old')]),
  'aler-masts': scene(season(ford, 95, 265), 'The pine wood', 'Theophrastus 5.8', 'Masts among the branches',
    'A shipbuilder marks the tallest pines. A guide tells him about the fleet that came so close to shore that the branches broke its masts.', [
      choice('cut', 'Let him cut the marked trees', 'The first trunk takes two days to turn at the bend.', 'traders', 'old'),
      choice('spare', 'Keep the trees along the bank', 'The guide offers to show him a better wood inland.', 'old', 'traders')]),

  'buth-ruling': scene(season(lake, 21, 160), 'The council steps', 'Cicero, Atticus 16.16A and C', 'The consuls have decided',
    'A townsman reads out the ruling that was to leave his land alone. He asks where you intend to plant your barley.', [
      choice('share', 'Share the plain for one sowing', 'Two ploughs set out side by side.', 'old', 'new'),
      choice('copy', 'Ask for a certified copy', 'He sits down beside you to wait for the ship.', 'new', 'old')]),
  'buth-letter': scene(season(lake, 60, 245), 'The archive', 'Cicero, Atticus 16.16A', 'Caesar’s last word',
    'One party says Caesar promised. The other says he changed his mind. Both ask the clerk for the same missing letter.', [
      choice('wait', 'Hold the claims over', 'The clerk looks under the lid of the chest again.', 'old', 'new'),
      choice('survey', 'Let the survey proceed', 'A townsman follows the cord with a writing tablet.', 'new', 'old')]),
  'buth-bridge': scene(w => season(lake, 40, 230)(w) && bridged(w), 'The bridge', 'The long bridge at Buthrotum.', 'Nobody pays the ferryman',
    'Since the bridge was laid the ferryman has had one passenger, and that was his brother. He sits by the first span and tells every driver how a plank sounds before it goes.', [
      choice('toll', 'Let him take the toll on the bridge', 'He knows every cart by its axle. None gets past him.', 'old', 'traders'),
      choice('boat', 'Send the millstones by his boat', 'The planks last longer. He says so to everybody who crosses.', 'labourers', 'new')]),
  'buth-ferry': scene(w => season(lake, 40, 230)(w) && !bridged(w), 'The channel', 'The crossing at Buthrotum.', 'One more crossing',
    'The fields are across the water. The ferryman arrives when the tide turns. The settlers say the wheat keeps different hours.', [
      choice('turn', 'Let him choose the hour', 'The cart reaches the far bank without a wet wheel.', 'old', 'new'),
      choice('pole', 'Send two settlers to help pole', 'Both are asleep by supper.', 'new', 'labourers')]),
  'buth-weirs': scene(season(lake, 120, 320), 'The reed beds', 'The tidal channel at Buthrotum.', 'Two tides',
    'A family has tended the weirs for generations. The newcomers ask for the fish that swim in the other direction.', [
      choice('family', 'Keep the family’s rights', 'The eldest daughter shows you where the eels turn.', 'old', 'new'),
      choice('ebb', 'Give the settlers the ebb tide', 'Everyone now owns a different water clock.', 'new', 'old')]),
  'buth-freed': scene(season(lake, 90, 285), 'The theatre', 'The Greek manumission inscriptions at Buthrotum.', 'Room for a name',
    'A woman asks to have her freedom cut into the stone beside the names of the others. The stonecutter says there is room if he writes small.', [
      choice('stone', 'Find room beside the others', 'She traces each Greek letter with a finger.', 'freed', 'landed'),
      choice('roll', 'Enter her name in the new register', 'She asks the clerk to read the name back to her.', 'new', 'old')]),

  'equi-meadow': scene(season(riders, 21, 200), 'The common meadow', 'Pliny 4.106. That the first settlers were horsemen is read from the name.', 'What the horse was given',
    'A rider has sold his lot and kept his horse. He says that Caesar gave the land to the two of them, and that the horse never agreed to the sale. It is in the common meadow, eating its half.', [
      choice('graze', 'Let the horse graze', 'By evening it has brought two friends.', 'veterans', 'smallholders'),
      choice('hay', 'Have him buy his hay', 'He pays, and wants it written down as the horse’s money.', 'smallholders', 'veterans')]),
  'equi-stakes': scene(season(riders, 40, 230), 'The landing', 'Caesar, Gallic War 1.8, on the wall from the lake to the Jura.', 'Old stakes',
    'Two boats have come from Genava with oak stakes, cheap. A centurion knows them. He drove them in himself, when Caesar shut the Helvetii out with nineteen miles of wall. The buyer is one of the Helvetii, and needs a fence.', [
      choice('sell', 'Let him have them', 'He sets them with the points up. The centurion comes to correct the spacing.', 'old', 'veterans'),
      choice('keep', 'Buy them for the common meadow', 'The horses look over the top.', 'veterans', 'old')]),
  'equi-hams': scene(season(riders, 100, 300), 'The road over the Jura', 'Strabo 4.3.2, on the salt pork of the Sequani.', 'Hams for Rome',
    'Eleven mules have come down from the pass with hams for Rome. One load smells. The Sequanian says that it smelt when he left home, and that this is what the Romans pay for.', [
      choice('pass', 'Send it on as it is', 'A month later a merchant writes for more of the same.', 'traders', 'new'),
      choice('salt', 'Have it salted again', 'It tastes of nothing now, and is praised for keeping so well.', 'new', 'traders')]),
  'equi-tolls': scene(season(riders, 120, 260), 'The inn by the landing', 'Caesar, Gallic War 3.1, and Strabo 4.6.7, on the tolls of the passes.', 'What the pass costs',
    'A merchant has come over the Alps from Italy. He paid the Salassi, then the Veragri, and then a man who said that he was neither. He would like the last payment back, and has come to the first Roman town he saw.', [
      choice('letter', 'Write to the governor for him', 'The answer asks for a description of the man.', 'traders', 'old'),
      choice('board', 'Put the prices up on the landing', 'The next one pays the same, and is less surprised.', 'old', 'traders')]),
  'equi-figs': scene(season(riders, 60, 280), 'The market', 'Pliny 12.5, on Helico the smith.', 'Helico’s figs',
    'A smith has come home from Rome with dried figs, oil and wine. The old men call him Helico, after one who did the same long ago, and who is said to have set all Gaul marching on Italy. He asks for a stall.', [
      choice('stall', 'Give him one', 'He has sold out by noon. Nobody marches.', 'traders', 'landed'),
      choice('buy', 'Buy the figs for the riders', 'One of them bites into his and says the name of his village.', 'veterans', 'traders')]),

  'mura-miles': scene(season(pass, 21, 240), 'The inn on the road', 'The stone of Polla (CIL I² 638), which gives 74 miles to Muranum and 123 to Consentia.', 'Forty-nine miles',
    'A carter was hired by the mile to Consentia and has come back with a bill for fifty-three. The consul’s stone makes it forty-nine. The carter says that the consul did not have this mule.', [
      choice('stone', 'Pay by the stone', 'He takes the money, and next time asks to be paid by the day.', 'landed', 'traders'),
      choice('mule', 'Pay by the mule', 'By summer it is fifty-five miles to Consentia.', 'traders', 'landed')]),
  'mura-letters': scene(season(pass, 60, 330), 'The inn on the road', 'The stone of Polla (CIL I² 638), whose author posted letter-carriers along the road.', 'On public business',
    'Another letter-carrier has slept here, eaten here and changed his mule here. He leaves a receipt with a seal on it. The innkeeper has a box of them. He asks who changes them into money.', [
      choice('village', 'Pay him from the village chest', 'He gives you the box. It is heavier than it looks, and worth nothing.', 'traders', 'smallholders'),
      choice('rome', 'Send the box to Rome with the next carrier', 'The carrier signs for it.', 'smallholders', 'traders')]),
  'mura-dolls': scene(season(pass, 296, 312), 'The shrine at the crossroads', 'Festus, On the Meaning of Words, under “pilae”, on the feast of the crossroads; Dionysius of Halicarnassus 4.14.', 'One doll too many',
    'On the night before the feast a doll of wool is hung up at the crossroads for every free person, and a ball for every slave. This year there is one doll more than there are free people. An old herdsman is standing beside it, looking at something else.', [
      choice('leave', 'You have counted wrong', 'You count again, aloud, and get it wrong again.', 'labourers', 'landed'),
      choice('ball', 'Have it changed for a ball', 'It is done in a moment. He asks whether he may keep the doll.', 'landed', 'labourers')]),
  'mura-snow': scene(season(pass, 270, 345), 'The road to the pass', 'Siculus Flaccus, On the Conditions of Land, on the masters of country districts, who call out the landholders to mend the side roads.', 'Eleven baskets of fish',
    'A praetor’s cook is stuck in the snow below the pass, with eleven baskets of fish for his master’s table at Rhegium. The road is the village’s to clear. The village points out that Rhegium is by the sea.', [
      choice('dig', 'Call everybody out to dig', 'They bring him down by dark. The fish has kept very well.', 'old', 'smallholders'),
      choice('wait', 'Take him up some hay and a blanket', 'It thaws on the third day. For a week the whole road smells of the praetor’s dinner.', 'smallholders', 'old')]),
  'mura-sausage': scene(season(pass, 100, 300), 'The market', 'Varro, On the Latin Language 5.111, and Cicero, Letters to Friends 9.16, on the sausage called lucanica.', 'Lucanian sausage',
    'The soldiers call this sausage a Lucanian, because they learnt it here. Two women sell it on the road. Each says that it was her grandmother who taught the legions. A third has set up opposite, and says that hers taught the grandmothers.', [
      choice('board', 'Let one of them put up a board', 'The other two put up boards as well. Theirs are larger.', 'old', 'new'),
      choice('taste', 'Taste all three, and give no opinion', 'You are asked to come back tomorrow, in case you were hungry.', 'new', 'old')]),
});
