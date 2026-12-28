// The three board games in words: what they are called, how they are played, and which of their rules somebody wrote down. The simulation
// reads this and nothing else of them: who plays whom matters to a campaign, and not how (opponents.js).

/** A rule, and what it rests on. */
export const attested = (text, from) => ({ mark: 'attested', text, from }), inferred = (text, from) => ({ mark: 'inferred', text, from }), invented = (text, from) => ({ mark: 'invented', text, from });
/** `stones` are the lengths on offer, the first the usual one; `skill` names two talents of a person that make a good player; `levels` is what each of the three opponents is told. */
export const BOARD_GAMES = Object.freeze({
  latrunculi: {
    name: 'Little soldiers', latin: 'Ludus latrunculorum', kind: 'Strategy, no dice', stones: [[16, 'Sixteen stones'], [24, 'Twenty-four, a crowded board']], skill: ['war', 'law'],
    text: 'Two armies on a board of squares. Take an enemy between two of yours: he is tied, and then he is lost.',
    levels: { easy: { ms: 200, depth: 1, slack: 16 }, normal: { ms: 400, depth: 3, slack: 4 }, hard: { ms: 800, depth: 12 } },
    how: [
      inferred('First the stones are put down, one each in turn, on any free square. Nothing can be tied yet.', 'The Praise of Piso (192–193) has an open board on which stones are set out with skill.'),
      inferred('Then one stone moves in each turn: a step along a row or a column, or a leap over a single stone of either side, and on over the next if there is one.', 'Drawn from Ovid, who wants a stone called back and none left to flee alone (Tristia 2.477–480).'),
      attested('A stone between two enemies, in a row or a column, is caught.', 'Ovid, Art of Love 3.357–358; Martial 14.17.'),
      attested('It is not lost at once. It is tied, and may still get out.', 'Seneca, Letters 117.30.'),
      inferred('A tied stone is turned over and cannot move. In a later turn its captor may take it up instead of moving. It is free again as soon as one of the two that hold it leaves or is tied itself.', 'Schädler’s reading of the same letter.'),
      inferred('A stone in a corner is tied from the two squares beside it. Nobody may step between two enemies, unless he ties one of them by it.', 'Schädler.'),
      inferred('Whoever has one stone left has lost, and so has whoever cannot move.', 'Plato has bad players shut in at the end with no move left (Republic 487b), at a Greek game of the kind.'),
      invented('After twenty turns each in which no stone is taken up, the stones are counted.', 'Julius Canus, called away from the board to his death, counted, and was one ahead (Seneca, On Tranquillity 14.7).')
    ],
    source: 'No book of rules survives. These are Ulrich Schädler’s (1994 and 2001), put together from what the poets and Seneca say in passing. Boards of seven by eight up to eleven by twelve squares have been found; this one is eight by eight. Varro, who wrote in the forties BCE, is the first to name the game (On the Latin Language 10.22). The Greeks had one like it, the City (Pollux 9.98). A board that would have suited both was no rare thing, so the game stands here in earlier years as well: that is a guess.'
  },
  scripta: {
    name: 'Twelve points', latin: 'Ludus duodecim scriptorum', kind: 'Dice and judgement', stones: [[5, 'Five stones, a short game'], [15, 'Fifteen, a whole evening']], skill: ['trade', 'speech'],
    text: 'A race round three rows of twelve, by the throw of two dice. A stone that stands alone can be sent back to the beginning.',
    levels: { easy: { noise: 26 }, normal: { noise: 6 }, hard: { ahead: 6 } },
    how: [
      attested('The board has three rows of twelve signs, parted in the middle. A board from Ostia carries letters that show the way: along the middle row, then round the outside.', 'CIL XIV 5317. Many such boards are known, most of them later.'),
      inferred('Two dice are thrown, and each moves a stone by its number. One stone may use both, one after the other.', 'Schädler takes “twelve points” for the highest throw of two dice. Later ages threw three.'),
      inferred('All stones begin off the board and come in on the middle row. As long as any of yours are still off it, one must come in first if the throw allows, and none may leave the middle row.', 'Schädler, from the letters on the board.'),
      inferred('Two stones on a place hold it, and no enemy can stop there. One alone can be struck, and begins again.', 'From the game that the emperor Zeno lost by a single throw, five centuries later (Palatine Anthology 9.482).'),
      inferred('When all are in the last six places they are borne off. Whoever has none left has won.', 'As in later games of the family.'),
      invented('Two of a kind count four times.', 'Borrowed from backgammon.'),
      invented('The short game with five stones.', 'Zeno played with fifteen.')
    ],
    source: 'Publius Mucius Scaevola, consul in 133 BCE, was known for his play (Cicero, On the Orator 1.217). It is told of a Scaevola that he lost a game, went over every throw of it on the way to his farm, found his mistake, and turned back to say so (Quintilian 11.2.38). The rules follow Ulrich Schädler’s reconstruction (1995). A mirror from Praeneste of the third or second century BCE, with a youth and a girl at a board, was long taken for this game; it is now thought to show the Greek game of five lines (British Museum 1898,0716.4).'
  },
  lapilli: {
    name: 'Three pebbles', latin: 'Terni lapilli', kind: 'Short, no dice', stones: [[3, 'Three pebbles each']], skill: ['rites', 'speech'],
    text: 'Three stones each on a scratched tile. Bring yours into a line. Two rounds win.',
    levels: { easy: { reach: 0 }, normal: { reach: 3 }, hard: {} },
    how: [
      attested('A small board takes three stones a side, and whoever brings his into a line has won.', 'Ovid, Art of Love 3.365–366; Tristia 2.481–482.'),
      inferred('The stones are put down in turn. When all six are down, one is pushed in each turn along a line to the next free point.', 'So Alfonso X describes it in 1284. Schädler thinks that the game has not changed.'),
      invented('The first stone may not go to the middle.', 'Whoever may begin there wins against any defence: the game is small enough to be reckoned to the end.'),
      invented('A position that comes a third time ends the round, and so do forty pushes without a line. Nobody has won it then.', 'Without this, two careful players never get up.')
    ],
    source: 'Our only witness is Ovid, who wrote about 1 BCE, a generation after the Republic: for the years of these campaigns the game is a guess. He gives it no name; this one is made of his words. Squares crossed by lines are scratched into pavements and steps in many Roman towns. The wheels with eight spokes that are found beside them were long taken for boards of the same game, which is now doubted (Heimann and Schädler 2014).'
  }
});
export const LEVELS = Object.freeze(['easy', 'normal', 'hard']);
