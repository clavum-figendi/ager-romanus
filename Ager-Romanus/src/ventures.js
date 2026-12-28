// Orders the magistrate gives in person (civicRevision 'civic-v7'): in battle, at the gate, on the quay, at a friend's table and abroad.
import { BATTLE_ORDER, MEND_ORDER, PURSUE_ORDER, RANSOM_ORDER, fight, mend, pursue, ransom } from './battle.js';
import { DEAL_ORDER, AUDIENCE_ORDER, deal, audience } from './callers.js';
import { go, act, home, away } from './visit.js';
import { BOARD_OPEN, BOARD_CLOSE, open, close } from './board-games.js';

const ORDERS = Object.freeze({ [BATTLE_ORDER]: fight, [PURSUE_ORDER]: pursue, [MEND_ORDER]: mend, [RANSOM_ORDER]: ransom, [DEAL_ORDER]: deal, [AUDIENCE_ORDER]: audience, 'visit.go': go, 'visit.act': act, 'visit.home': home, [BOARD_OPEN]: open, [BOARD_CLOSE]: close });
/** Nobody can be in two places. */
const HERE = new Set([BATTLE_ORDER, PURSUE_ORDER, DEAL_ORDER, AUDIENCE_ORDER, 'games.open', 'games.close', 'civic.speech']);
export const isVenture = type => Object.hasOwn(ORDERS, type);
export const ventureSyntax = c => ORDERS[c.type].syntax(c);
export const ventureIssue = (w, c) => HERE.has(c.type) && away(w) ? 'You are away from the town.' : isVenture(c.type) ? ORDERS[c.type].issue(w, c) : '';
export const runVenture = (w, c, ctx) => ORDERS[c.type].run(w, c, ctx);
