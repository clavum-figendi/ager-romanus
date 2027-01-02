// The two foundations share neither a civic roll nor a rule for service.
// A date on a scene fixes its setting. All the speakers, options and costs are invented.
import { o, rome } from './kit.js';
import { tale } from './tales.js';
import { at, during, season, seen, warm } from './tale-kit.js';

const anxur = at('tarracina-329'), liris = at('fregellae-328');
const neighbour = p => p.interest === 'earlier';
const boatman = p => p.roles.includes('boatman');
const favour = n => (w, c) => warm(w, c, n);

export const FOURTH_CENTURY = Object.freeze({
  'anxur-furrow': tale({
    place: 'Below the heights', when: during(anxur, 329, 23, 96), once: true, dated: true, chain: true,
    source: 'Livy 8.21 gives three hundred settlers and two iugera apiece. The path and the exchange are invented.',
    scenes: [{
      title: 'The width of a boat',
      text: 'You have the end lot. At first light a woman comes up from the strand with a coil of rope. Her family hauls its boat up here in bad weather. She asks you to leave a strip of your two iugera unploughed.',
      facts: seen('A row of shallow grooves runs through the grass. The last one ends well short of the fig tree.'),
      options: [
        o('strip', 'Leave the whole strip in grass', 'She knots the rope to mark its width. The man on the next lot begins to pace his own boundary.', { leans: { earlier: 9, smallholders: -5 } }),
        o('sow', 'Sow the ground you received', 'The boat stays low on the shingle. She turns it on its side and props it with stones.', { leans: { earlier: -8, smallholders: 5 } }),
        o('turn', 'Show her where to turn short of the fig tree', 'She tries the turn with the rope pulled taut. One more furrow will fit.', { present: true, fair: 1, leans: { earlier: 5, smallholders: 3 } }),
      ],
    }, {
      wait: 104, title: 'A night of heavy water',
      text: {
        strip: 'Two boats lie side by side on the grass after the gale. The second crew has slept in your shed. They want leave to mend their hull here.',
        sow: 'The sea has thrown the boat across your furrows. In the morning her sons stand in the mud holding a broken rib.',
        turn: 'The boat rode out the gale under your fig tree. The crew of a second boat tried to follow it and struck a stone.',
      },
      facts: seen('The boat timbers are still wet. Oak pegs lie ready in a little heap.'),
      options: [
        o('yard', 'Lend them the shed and your adze', 'At dusk the little boy sweeps up the shavings and brings them to your hearth.', { leans: { earlier: 7, labourers: 4, landed: -4 } }),
        o('clear', 'Have the ground cleared before dark', 'They carry the loose gear down first. The last man walks backwards with the rope.', { leans: { smallholders: 5, earlier: -6 } }),
      ],
    }],
  }),
  'anxur-patron': tale({
    place: 'A courtyard on the heights', when: during(anxur, 329, 172, 288), once: true, dated: true,
    source: 'Livy 8.15 on the opposition to the first plebeian praetor at Rome. This dispute among settlers is invented. No local rule reserving an office is known.',
    scenes: [{
      title: 'Whose name comes first?',
      text: 'Your neighbours want someone to speak at Rome about the lots. A settler offers his patrician patron’s good offices. A plebeian who helped measure the fields can go himself. “They heard Publilius when he stood for praetor,” he says. “Will they hear me about a ditch?”',
      facts: seen('The plebeian has brought a cord with a knot for every bend in the ditch. The patron’s man has come for the names of the households that will back him.'),
      options: [
        o('patron', 'Put the case in the patron’s hands', 'His man asks who among you will come to greet the patron when next in Rome.', { leans: { landed: 7, smallholders: -4 }, effect: w => rome(w, 3) }),
        o('witness', 'Send the man who measured the plots', 'He coils the cord around his wrist. Three farmers offer him lodging on the way.', { fair: 1, leans: { smallholders: 8, landed: -5 } }),
        o('both', 'Have the patron introduce the witness', 'The two men go out together, still arguing over who should do the talking.', { present: true, leans: { smallholders: 4, landed: 2 }, effect: w => rome(w, 1) }),
      ],
    }],
  }),
  'anxur-privernum': tale({
    place: 'The inland track', when: season(anxur, 55, 216), who: neighbour, once: true,
    source: 'Livy 8.21 reports a Roman vote on citizenship for Privernum just before the Anxur notice. He gives no equivalent ruling here on earlier residents. The family is invented.',
    scenes: [{
      title: 'Two brothers, two lists',
      text: (w, c, p) => 'A family from Privernum has sent word of the vote at Rome. ' + p.name + ' has kin on both sides of the ridge. One brother claims a share here on the strength of the vote there. The other was here to see the lots measured.',
      facts: seen('The brothers agree on the edge of the field. They disagree over the right to cut reeds below it.'),
      options: [
        o('share', 'Let both cut reeds on your ground this year', 'The brothers set off down the track with a single sickle between them.', { leans: { earlier: 7, landed: -4 }, effect: favour(3) }),
        o('separate', 'Stand witness to the allotment alone', 'The brother who came from Privernum leaves the reeds tied in bundles on the path.', { leans: { smallholders: 6, earlier: -4 } }),
        o('speak', 'Offer to take both claims to Rome', 'Each gives you a different account of their father’s wishes.', { leans: { earlier: 4, traders: -3 }, effect: w => rome(w, -1) }),
      ],
    }],
  }),
  'anxur-beacon': tale({
    affair: 'alarm', place: 'The lookout above the beach', when: during(anxur, 328, 42, 195), once: true, dated: true,
    source: 'Livy 27.38 and 36.3 record much later arguments over service by maritime colonists. The watch and the call for men are invented. No founding exemption is assumed.',
    scenes: [{
      title: 'A gap in the watch',
      text: 'A messenger wants men ready to leave at dawn. Two of the names he reads are keeping the lookout tonight. A father offers his sons in their place if they can keep the catch from the next haul.',
      facts: seen('From the lower ledge the point hides the boat beach. One man alone cannot see both approaches.'),
      options: [
        o('kin', 'Accept the father’s bargain for one night', 'The boys bring their own cloaks. Their father is already untying a net.', { leans: { traders: -4, labourers: 6 } }),
        o('relief', 'Ask Rome for relief and keep the pair here', 'The messenger takes the two names down a second time, very slowly.', { leans: { smallholders: 6, veterans: -4 }, effect: w => rome(w, -3) }),
        o('watch', 'Take one post yourself and put a neighbour on the other', 'The messenger has his men. By morning your cloak is stiff with salt.', { present: true, fair: 1, effect: w => rome(w, 2) }),
      ],
    }],
  }),
  'anxur-haul': tale({
    place: 'The net racks', when: season(anxur, 220, 342), who: boatman, once: true,
    source: 'An invented shore bargain at the coastal site of Anxur. Livy 8.21 gives only the land allotments.',
    scenes: [{
      title: 'A share for the hands on shore',
      text: (w, c, p) => p.name + ' lets a lead weight swing from a length of broken mesh. “The men in the boat say we lost half the catch pulling too fast. Ask them how old that net is.” Your household owns a share in the boat.',
      facts: seen('The broken edge is thick with old knots. A new cord has cut through several of them.'),
      options: [
        o('boat', 'Pay the boat crew before dividing the rest', 'The shore gang leaves its end of the net in the wash.', { leans: { traders: 7, labourers: -6 }, effect: favour(-3) }),
        o('hands', 'Give the shore gang a full share', 'A woman tips the little fish into a basket and divides the larger ones by hand.', { leans: { labourers: 7, traders: -4 }, effect: favour(4) }),
        o('mesh', 'Splice the net together before dividing the catch', 'The two gangs face one another along the tear. A child passes the shuttle through.', { present: true, fair: 1, leans: { labourers: 4, traders: 2 } }),
      ],
    }],
  }),

  'freg-ash': tale({
    place: 'At the edge of the terrace', when: during(liris, 328, 26, 118), dated: true, once: true, chain: true,
    source: 'Livy 8.22–23 associates this land with Signia, the Volsci and a Samnite claim by conquest. The hearth and claimants are invented. The older town’s location is uncertain.',
    scenes: [{
      title: 'The hearth beneath your hedge',
      text: 'A plough has lifted a lump of burnt clay. A herdsman says his mother cooked here before the Samnites came. A settler from Signia says his people had this ground before the Volsci. Both ask you to vouch for the boundary.',
      facts: seen('Ash, a pot rim and a line of post holes. The hedge is much younger than any of them.'),
      options: [
        o('signia', 'Stand by the man from Signia', 'He sets his heel against a stone. The herdsman takes the clay away in his cloak.', { leans: { smallholders: 7, earlier: -8 } }),
        o('pasture', 'Leave the edge open to the herd', 'A ewe noses the fresh earth. The settler asks who will pay for the trampled shoots.', { leans: { earlier: 9, smallholders: -5 } }),
        o('trace', 'Walk the line of post holes with both men', 'The line turns under the hedge and runs on into the next lot. A third man joins you.', { present: true, fair: 1, leans: { earlier: 4, tenants: 4 } }),
      ],
    }, {
      wait: 84, title: 'The way down to water',
      text: {
        signia: 'The man from Signia has fenced his ground. At midday the flock stands along the fence, bleating at the smell of the river.',
        pasture: 'The flock goes through freely. Lambs are straying into your beans and the herdsman has sent his daughter to bring them back.',
        trace: 'The line of posts leads to the head of an old track. The three lot holders ask you to lay a gate across it.',
      },
      facts: seen('There is room beside the bank for a single file of animals if somebody clears the brush.'),
      options: [
        o('bank', 'Clear a passage along your bank', 'The herdsman cuts the brush. You drag the branches uphill for winter fuel.', { fair: 1, leans: { earlier: 6, tenants: 3, landed: -4 } }),
        o('gate', 'Give the nearest ploughman charge of a gate', 'The flock will have to wait whenever he takes his oxen out.', { leans: { smallholders: 6, earlier: -5 } }),
      ],
    }],
  }),
  'freg-roll': tale({
    place: 'The settlers’ hearths', when: during(liris, 328, 168, 268), dated: true, once: true,
    source: 'Livy 8.15 on a plebeian reaching the Roman praetorship and 27.9–10 on the later Latin colony. The family and its dispute are invented.',
    scenes: [{
      title: 'A name that carries across the river',
      text: 'A settler from a wealthy plebeian family at Rome has lent oxen to four households. His cousin in Rome serves a patrician house. He offers the cousin’s help if you will speak for him when the colonists choose their own officers. A tenant asks whether a patron in Rome gets a voice here too.',
      facts: seen('Two of the borrowers are waiting by the fire. The other two have sent the yokes back.'),
      options: [
        o('back', 'Pledge the support of your house', 'He sends for the two yokes. By evening both are back on the farms.', { leans: { landed: 7, tenants: -6 }, effect: w => rome(w, 2) }),
        o('refuse', 'Leave each borrower to speak for himself', 'A tenant stays by the hearth until the lender has gone. He has a name of his own to put forward.', { fair: 1, leans: { tenants: 8, landed: -5 } }),
        o('witness', 'Ask the borrowers what they promised', 'All four owe days with a sickle at harvest. Nobody remembers promising a vote.', { present: true, leans: { tenants: 4, smallholders: 4, landed: -2 } }),
      ],
    }],
  }),
  'freg-grievance': tale({
    place: 'The Liris bank', when: during(liris, 327, 142, 260), dated: true, once: true,
    source: 'Livy 8.23 puts the objection in the mouths of the Samnites answering Roman envoys. These traders and their warning are invented.',
    scenes: [{
      title: 'What the drovers heard',
      text: 'Drovers say the Samnites have answered Rome. They say they took Fregellae from the Volsci and destroyed it, and Rome has put a colony on their land. Your men are due to take pack animals across the river tomorrow.',
      facts: seen('Other traders have unloaded on this bank. A boy speaking for the drovers has been counting the beasts.'),
      options: [
        o('unload', 'Unload here and send word to Rome', 'Your men return with the packs. The message travels faster on a light horse.', { leans: { traders: -5, veterans: 6 }, effect: w => rome(w, 2) }),
        o('escort', 'Hire the drovers as guides', 'Each man puts a hand on a halter. They take the animals down in pairs.', { leans: { traders: 7, veterans: -4 } }),
        o('meet', 'Agree to exchange loads at the water’s edge', 'The animals never cross. The boy scratches a mark in the sand for each pack.', { present: true, fair: 1, leans: { traders: 3, earlier: 6 } }),
      ],
    }],
  }),
  'freg-muster': tale({
    affair: 'alarm', place: 'The path up from the river', when: season(liris, 94, 158), once: true,
    source: 'Livy 9.12 describes a later night attack with fighting in the streets. The watch rota and the harvest clash are invented.',
    scenes: [{
      title: 'Who sleeps in the fields?',
      text: 'At harvest the quickest way to keep the grain dry is to sleep beside it. The men guarding the river want every household within a shout of the path. The reapers say a wet night will cost the town its bread.',
      facts: seen('From halfway up the slope you can see both the threshing ground and the bend in the path.'),
      options: [
        o('reap', 'Leave the reapers with the grain', 'They lay their cloaks over the last unthreshed sheaves and watch the clouds.', { leans: { smallholders: 7, veterans: -5 } }),
        o('guard', 'Call everyone back at dusk', 'The young men carry as many sheaves as they can on their backs.', { leans: { veterans: 8, smallholders: -6 } }),
        o('relay', 'Set a second watch on the slope', 'The first shout reaches the fields before the man below can draw a second breath.', { present: true, fair: 1, leans: { veterans: 4, labourers: -3, smallholders: 5 } }),
      ],
    }],
  }),
  'freg-crossing': tale({
    place: 'At the water line', when: season(liris, 242, 349), who: neighbour, once: true,
    source: 'An invented incident at the Liris crossing. The bridge in Livy 26.9 belongs to the war against Hannibal. No built bridge is assumed here.',
    scenes: [{
      title: 'The lost pole',
      text: (w, c, p) => 'A cart has gone over in the shallows. ' + p.name + ' saw the driver take the pole that marked a deep hole. He says he needed a lever to free a wheel. Two families are waiting with their grain.',
      facts: seen('A fresh break shows pale above the mud. The bottom of the pole is still wedged among the stones.'),
      options: [
        o('driver', 'Make the driver cut another pole', 'He lays his cloak across the load and goes upstream with an axe.', { leans: { smallholders: 6, traders: -5 } }),
        o('load', 'Have your carriers bring the grain over', 'The carriers wade across with sacks on their shoulders. The children follow in their footprints.', { leans: { traders: 6, labourers: -4 }, effect: favour(3) }),
        o('pool', 'Mark the hole from the bank with two stakes', 'The drivers line up the stakes and lead the next team through on the gravel.', { present: true, fair: 1, leans: { earlier: 5, traders: 4 } }),
      ],
    }],
  }),
});
