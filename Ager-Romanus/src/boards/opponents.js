// The three games as they are played: the rules of each by its name, and whoever sits on the other side.
import * as latrunculi from './latrunculi.js';
import * as scripta from './scripta.js';
import * as lapilli from './lapilli.js';
import { BOARD_GAMES } from './lore.js';

export const RULES = Object.freeze({ latrunculi, scripta, lapilli });
/** The opponent's next move, thought out wherever this runs: in the page or beside it (background.js). */
export const reply = ({ game, state, level }) => RULES[game].think(state, BOARD_GAMES[game].levels[level]);
