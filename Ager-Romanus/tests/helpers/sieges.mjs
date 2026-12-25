import { SIEGES } from '../../src/sieges.js';
/** The towns whose recorded sieges and raids are told as news of a neighbour. */
export const PEOPLE_SIEGES = [...new Set(SIEGES.map(s => s.town))];
