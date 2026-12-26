// How somebody answers a word before a vote or a greeting in the forum: by his nature, by his reasons, and by what the
// proposal is about. All invented. {name}, {He}, {he}, {him}, {his} are the one who speaks.

/** What is said on each proposal: a voice for it, a voice against it, and the thing itself as somebody would name his wish. */
export const VIEWS = Object.freeze({
  running: ['“A gutter costs less than a wall. Mend the gutter.”', '“Every year the clerks need a little more. I should like to be a clerk.”', 'a town whose gutters are mended'],
  seed: ['“If they do not sow, we shall feed them next year. Seed is cheaper.”', '“They will eat it. I would, in their place, and then I would not pay it back either.”', 'seed for those who have none'],
  store: ['“What is it there for, if not for this? It is not getting any better.”', '“Hand it out now, and I should like to see your faces in February.”', 'the store opened'],
  stock: ['“It is cheap now. In winter we shall all be very clever about it.”', '“So the town becomes a grain dealer. And who is to buy from the grain dealers?”', 'grain put by while it is cheap'],
  embassy: ['“Somebody has to go and be polite. By letter they do not even see our good cloaks.”', '“Two men, four mules, and at the end a speech. We could have written.”', 'envoys who are seen'],
  relief: ['“Twenty families sold up are twenty empty farms. Who is going to buy them all?”', '“I have lent money, and I have been laughed at, and now I am to pay for it as well.”', 'something done about the debts'],
  water: ['“My wife was up at the second watch to be first in the queue. I should like to sleep.”', '“We have lived here for years, and nobody has died of thirst. Somebody will get rich on that hole.”', 'a well nearby'],
  streets: ['“I lost an axle there. I should be glad to show you the place.”', '“It will be mud again by the next winter, only dearer mud.”', 'a road that carts can use'],
  trade: ['“Ships go where there is a post to tie up to. It is as simple as that.”', '“For the dealers, once more. Has a dealer ever paid for a field of mine?”', 'a proper market'],
  walls: ['“I was once in a town without one. For one night.”', '“Stones do not fight. And who is to carry them up there? I know who.”', 'a wall that would hold'],
  temple: ['“We have a store for our grain and none for our gods. They will have noticed.”', '“The gods have waited until now. The roof of the store has not.”', 'a proper house for the god'],
  yards: ['“You cannot put up a beam that nobody has cut.”', '“Men paid by the month work by the month.”', 'timber and stone that can be had'],
  plots: ['“They came here for land, and they are standing in the street. Give them the land.”', '“Our cattle have grazed there since the first year. Where are they to go, then?”', 'the plots marked out'],
  rents: ['“It lies there and brings in nothing. Let somebody pay for it.”', '“We have always cut our hay there. Now we are to pay for our own hay.”', 'the public land let'],
  measures: ['“My bushel is as big as it should be. I should like to see his.”', '“One more man with a list, and he wants to be paid by the stall.”', 'honest measures'],
  purchase: ['“The sea is open and we have money. In a month we shall have neither.”', '“And our own farmers may keep their corn, I take it, and look at it.”', 'grain from over the sea'],
  dealers: ['“Take the dues off, and they will come by themselves. They can smell it.”', '“With foreign grain at that price I need not harvest at all.”', 'grain ships that pay no dues'],
  levy: ['“The chest is empty. Those who have something are sitting in this room.”', '“Once, you say. I have never yet paid anything once.”', 'those who have more to pay more'],
  strike: ['“One can give change with it. You do not know how one misses that.”', '“And the next one weighs a little less, and so does the one after.”', 'small coin'],
  contingent: ['“We have sworn to it. One pays that, and does not talk about it.”', '“It is always the same farms that they come from. Go and look at them.”', 'our men paid and on time'],
  watch: ['“I would rather be laughed at for a watch too many.”', '“Who mends my roof meanwhile, if I am standing on yours?”', 'men on the wall'],
  treaty: ['“It is easier to ask as long as nobody is angry.”', '“They will say yes, eat our dinner, and do what they did before.”', 'something settled with the neighbours'],
  suits: ['“I have been waiting for a judge since the vintage.”', '“A judge who sits has cases. If nobody sat, we should agree.”', 'a judge who sits'],
  charge: ['“It has been said behind so many doors. Let it be said once aloud.”', '“Today him. I ask myself who is next on the list.”', 'the thing brought into the open'],
  poll: ['“The year is over. Let them vote, and we shall see.”', '“In the middle of the harvest? Then the barbers will choose.”', 'a day named for the vote'],
  roll: ['“I should like to be written down. Then I shall have been here.”', '“They count you, and then they know where you live.”', 'a proper list of who belongs here'],
  hold: ['“Those who are here are hungry. More mouths next year.”', '“They have sold their houses already. They are sitting on their bundles.”', 'no more families until there is bread'],
  settlers: ['“There are houses here with nobody in them. At night one can hear it.”', '“New people, new quarrels, and everyone wants the field by the water.”', 'people for the empty houses'],
  feast: ['“Three days. We have not had anything to laugh at since the spring.”', '“Three days’ work is what it costs. The ox is the least of it.”', 'three days of holiday'],
  vow: ['“It was asked for, and it was given. Now one says thank you.”', '“One can promise too much, to a god as well.”', 'a vow made properly'],
});
/** Won over, by nature: by reason alone, and when he was of your mind already. */
export const WON = Object.freeze({
  careful: ['{He} wants to hear the figure once more. “Then yes,” {he} says. “But I shall count afterwards.”', '“You need not have come up all those stairs,” {he} says. {He} had worked it out for {him}self already.'],
  greedy: ['“And who gets the contract?” {he} asks. {He} does not wait for the answer.', '{He} is for it, and has been since {he} heard the sum.'],
  honest: ['“You might have said that at once,” {he} says. “I had been told something else.”', '“I said so to your face last week,” {he} says. “I have not changed.”'],
  idle: ['“If it does not take long,” {he} says. {He} will come, and {he} will sit near the door.', '{He} has not read it, and is for it, and would like to go on sitting in the sun.'],
  bold: ['{He} interrupts you halfway. “Of course we do it. I thought that you would ask for more.”', '“At last,” {he} says, so loudly that two people turn round.'],
  vain: ['{He} asks whether you would mention that {he} was the first. You would. {He} is the first.', '{He} had meant to propose it {him}self, {he} says, one of these days.'],
  devout: ['{He} looks up, sees nothing against it, and gives you {his} hand.', '“I have asked about it already,” {he} says. {He} does not mean that {he} asked a person.'],
  stubborn: ['{He} argues until the lamps are lit. Then {he} agrees, as if it had been {his} own idea.', '{He} contradicts you on three points, and is of the same opinion.'],
});
/** Not won over, by the reason that weighs most with him. */
export const REFUSED_WORD = Object.freeze({
  money: '“{sum} coins?” {he} says. “There are {chest} in the chest. Show me the other hand.”', loss: '“And who pays for it? {Kind}, as usual.” {He} says it quite without anger.', man: '“If somebody else had brought it,” {he} says, and leaves the rest of it unsaid.', dear: '{He} counts on {his} fingers what else could be had for {sum} coins, and gets as far as six.',
  stubborn: '“No,” {he} says. You begin again from the beginning. “No,” {he} says.', other: '{He} listens to the end, and looks at the door. “I shall think about it,” {he} says, as one says it.', gain: '“Then what are my people to live on, in your opinion?” {he} asks. {He} would really like to know.', needed: '“Perhaps you are right,” {he} says. “But it has to be done, so I shall not say so.”',
});
/** A promise of your vote: believed, and not enough. */
export const PROMISE = Object.freeze({
  careful: ['“A vote for a vote.” {He} says it aloud, so that {his} son hears it as well.', '“I should like that in writing,” {he} says, and then that it was a joke. It was not.'], greedy: ['“One vote,” {he} says, “and you will look at my lease.” You will look at it.', '{He} turns your promise over like a coin from abroad, and gives it back.'],
  honest: ['“You need not promise me anything,” {he} says. “But since you have said it, I shall hold you to it.”', '“Do not promise me things,” {he} says. “I should only have to remember them.”'], idle: ['{He} is pleased. It saves {him} the trouble of thinking about it.', '“You will ask me to come and collect it,” {he} says, and yawns.'],
  bold: ['{He} strikes your palm so hard that it stings. “Done.”', '“A promise,” {he} says. “I had hoped for a fight.”'], vain: ['“You need me, then,” {he} says, and wants to hear it again.', '{He} would have liked to be asked before the others. {He} knows exactly who the others were.'],
  devout: ['{He} has you say it by Jupiter, with a pebble in your hand.', '“What one swears lightly,” {he} says, and does not finish.'], stubborn: ['“I shall remind you,” {he} says. {He} will. {He} reminds people of things from the year of the great flood.', '“You promised my brother something too,” {he} says. “He is still waiting.”'],
});
export const FAVOUR = Object.freeze(['“So that is what it was for,” {he} says. {He} pays {his} debts. You are quits.', '{He} owes you this, and it hurts {him}. “Not this,” {he} says. “Ask me for something else.” The debt stands.']);
/** A gift: accepted, accepted for nothing, and brought back. */
export const GIFT = Object.freeze({
  careful: ['{He} asks who has seen you come in. Then {he} puts it in the chest, under the blankets.', '{He} thanks you, and has the clerk write down the day.', '{He} brings it back in the evening, wrapped as it was.'], greedy: ['{He} weighs it in {his} hand while you talk, and agrees with every word.', '{He} keeps it. {He} says that it is a pity about the other thing.', '{He} sends it back, and says what it was worth.'],
  honest: ['{He} takes it, because you would be ashamed otherwise. {He} does not look at you.', '{He} does not take it.', '{He} gives it back in front of {his} door, by daylight, so that the neighbours can see it.'], idle: ['“Put it there,” {he} says. “Yes. With the others.”', '{He} has fallen asleep over the wine that you brought.', '{He} has it carried back. It is the most that anybody has ever seen {him} do.'],
  bold: ['“What is it that you want?” {he} says before you have put it down. “All right.”', '{He} drinks from the cup at once, to your health, and votes as {he} likes.', '{He} throws it over the wall, back into your yard.'], vain: ['It stands where every guest must see it. {He} tells them what you said when you brought it.', '{He} has one like it already, {he} says, a little larger.', '{He} returns it, with a longer letter than it deserved.'],
  devout: ['{He} puts it before the hearth gods, and there it stays. So do you, in a way.', '{He} gives it to the temple the same day. In {his} own name.', '{He} does not touch it. “Take it with you,” {he} says.'], stubborn: ['{He} says no three times, as is proper, and then takes it.', '{He} keeps it, and {his} opinion.', '{He} says no three times, and means it.'],
});
/** A greeting in the forum: from somebody cool, somebody who does not care either way, and a friend. */
export const GREET = Object.freeze({
  careful: ['{He} returns your greeting, exactly as long as it was.', '{He} looks to see who else has seen it, and then {he} smiles.', '{He} takes you aside, and tells you what is being said about you at the baths.'], greedy: ['“What does he want?” {he} asks the man beside {him}, not very quietly.', '{He} asks what your oil fetched this year, and knows better.', '{He} takes you by the arm and walks with you once round the forum, slowly, past everyone.'],
  honest: ['“We are not friends,” {he} says, “but good morning.”', '“You know my name,” {he} says. “Somebody has whispered it to you. It is all right.”', '“You look tired,” {he} says. Nobody else has told you that.'], idle: ['{He} raises one finger from the bench. It costs {him} something.', '{He} makes room for you in the sun. You talk about nothing, and it takes some time.', '{He} gets up. {His} friends remark on it.'],
  bold: ['“Ah, is there an election?” {he} calls across the square.', '{He} asks you straight out what you will do in the office. {He} listens to the answer as well.', '{He} embraces you, so that your cloak is on crooked for the rest of the morning.'], vain: ['{He} lets you wait until {he} has finished {his} sentence. It is a long one.', '{He} asks whether you have seen {his} new porch. You have. You go and see it again.', '{He} calls you by your first name, and looks round to see who has heard it.'],
  devout: ['{He} says that {he} has missed you at the sacrifices.', '{He} was on {his} way to the altar, and takes you along. You hold the incense.', '{He} says that {he} thinks of you at {his} hearth. You believe it.'], stubborn: ['{He} looks at you until you have gone past.', '{He} remembers your father, and in which year he was wrong about the drain.', '“You were right about that ditch,” {he} says. It has taken {him} two years.'],
});
/** Asked to bring something forward for you. */
export const ASKED = Object.freeze({
  own: '“I would have brought it myself,” {he} says, “if I had thought that anybody would listen.” {He} will bring it.', friend: '“For you,” {he} says. {He} does not ask what it is until {he} has said yes.', need: '“Somebody has to,” {he} says, and sighs, and reaches for {his} cloak. {He} will bring it.',
  cold: '{He} lets you finish, and then asks after your health.', loss: '“And what am I to tell my own people?” {he} asks. {He} will not bring it.', money: '“With that sum? There are {chest} coins in the chest.” {He} gives you the tablet back.', later: '“Not this year,” {he} says. “Ask me again when they have forgotten the last one.”',
});
/** Asked to walk round the forum with your man. */
export const PAIRED = Object.freeze({
  careful: '{He} has already worked out which of your friends are {his} friends too. {He} gives you {his} arm.', greedy: '“And we divide the cost of the dinners,” {he} says. You had expected something of the kind.', honest: '“I shall say what I think of you, if they ask,” {he} says. “So behave.”', idle: '{He} is glad to have somebody who does the walking.',
  bold: 'By noon {he} has quarrelled with two people on your behalf.', vain: '{He} walks on the right. You let {him}.', devout: 'You go to the temple first, together, so that everybody sees where it began.', stubborn: '“If we lose, it was your cloak,” {he} says. {He} does not leave your side all day.',
});
/** A friend who has gone along the benches for you. */
export const HEARD = Object.freeze(['{name} has gone along the benches for you.', '{name} stops you in the doorway.', '{name} has listened at the baths.', '{name} draws two rows of dots in the dust, and rubs out one of them.']);
/** He has the contract. */
export const HIRED = Object.freeze({
  careful: '{He} has the terms read to {him} once more, and stops the clerk at “half in advance”.', greedy: '“You will not regret it,” {he} says. {He} has said it to other towns too.', honest: '“It will be done when it is done,” {he} says, “and not before, and then it will stand.”', idle: '{He} thanks you, and sits down. {His} brother goes to look at the site.',
  bold: '“I start tomorrow,” {he} says. “Today, if somebody holds the ladder.”', vain: '{He} asks whether {his} name may go on it. Quite small. {He} shows you how small.', devout: '{He} goes to the temple before {he} goes to the lime pit.', stubborn: '{He} has the contract, and is still arguing about the price of sand.',
});
/** A word from you in a matter that is somebody else’s: from a friend, from anybody, and from a man he does not like. By letter, and in person after you have been there. */
export const WORD = Object.freeze({ letter: ['{He} has it read out twice, and says: “If he says so.”', '{He} reads your letter and puts it with the others. It is a small heap.', '{He} asks the messenger whether that is all, and goes on eating.'], there: ['“You have been there,” {he} says. “That is more than I have.” {He} will think about it.', '{He} lets you tell {him} what you saw, and asks one question, the right one.', '“So you have been there as well,” {he} says. {He} does not like it that you know more than {he} does.'], body: ['Your letter is read out between two others. Somebody asks who it was from.'] });
/** When it came to it, and he had your word: kept, and not kept. */
export const KEPT_WORD = Object.freeze({
  careful: '“You said that you would,” {he} says. {He} has crossed it out already.', greedy: '“Then we are quits,” {he} says, and sounds as if {he} were sorry about it.', honest: '{He} nods to you across the benches. That is all, and it is a good deal.', idle: '“Oh, that,” {he} says. {He} had forgotten that you owed it to {him}.',
  bold: '{He} calls your name out loud when it is over, so that the last row hears it as well.', vain: '{He} tells everybody that you had been convinced.', devout: '“Somebody was listening when you promised it,” {he} says. {He} means upstairs.', stubborn: '“I should have won without you too,” {he} says. {He} walks home with you all the same.',
});
export const BROKEN_WORD = Object.freeze({
  careful: '{He} looks for you on the benches, finds you, and makes a mark on {his} tablet.', greedy: '“That will cost you something,” {he} says quite kindly.', honest: '“I had told my son that one can rely on you,” {he} says.', idle: '{He} stays seated until the hall is empty. So do you.',
  bold: '“A word!” {he} calls after you. “He gave me his word!”', vain: '{He} greets everybody on the steps, and you are standing on the steps.', devout: '{He} asks you by which god it was, again.', stubborn: '{He} does not say anything. {He} will not say anything next year either.',
});
